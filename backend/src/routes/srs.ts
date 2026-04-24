import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();
router.use(requireAuth);

// SM-2 algorithm: quality 0-5 (0-2 = fail, 3-5 = pass)
function sm2(card: {
  interval: number;
  easeFactor: number;
  repetitions: number;
}, quality: number) {
  let { interval, easeFactor, repetitions } = card;

  if (quality >= 3) {
    if (repetitions === 0) interval = 1;
    else if (repetitions === 1) interval = 6;
    else interval = Math.round(interval * easeFactor);
    repetitions += 1;
  } else {
    repetitions = 0;
    interval = 1;
  }

  easeFactor = Math.max(1.3, easeFactor + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + interval);

  return { interval, easeFactor, repetitions, dueDate };
}

// POST /api/srs/review — submit a review result
// body: { wordId, quality } — quality: 5=easy, 3=hard, 1=again
router.post('/review', async (req: AuthRequest, res: Response) => {
  const { wordId, quality } = req.body;
  if (!wordId || quality === undefined) {
    res.status(400).json({ success: false, error: 'Thiếu wordId hoặc quality' });
    return;
  }

  const q = Math.min(5, Math.max(0, Number(quality)));

  const existing = await prisma.sRSCard.findUnique({
    where: { userId_wordId: { userId: req.userId!, wordId } },
  });

  const cardData = existing ?? { interval: 0, easeFactor: 2.5, repetitions: 0 };
  const next = sm2(cardData, q);

  const card = await prisma.sRSCard.upsert({
    where: { userId_wordId: { userId: req.userId!, wordId } },
    create: {
      userId: req.userId!,
      wordId,
      ...next,
      lastReviewed: new Date(),
    },
    update: {
      ...next,
      lastReviewed: new Date(),
    },
  });

  res.json({ success: true, data: card });
});

// GET /api/srs/due?deckId=xxx — get due cards for a deck (or all)
router.get('/due', async (req: AuthRequest, res: Response) => {
  const { deckId } = req.query;

  let wordIds: string[] | undefined;
  if (deckId) {
    const deckWords = await prisma.deckWord.findMany({
      where: { deckId: String(deckId) },
      select: { wordId: true },
    });
    wordIds = deckWords.map(dw => dw.wordId);
    if (wordIds.length === 0) {
      res.json({ success: true, data: [] });
      return;
    }
  }

  const now = new Date();
  const dueCards = await prisma.sRSCard.findMany({
    where: {
      userId: req.userId!,
      dueDate: { lte: now },
      ...(wordIds ? { wordId: { in: wordIds } } : {}),
    },
    include: {
      word: { select: { id: true, hanzi: true, pinyin: true, vietnamese: true } },
    },
    orderBy: { dueDate: 'asc' },
  });

  res.json({ success: true, data: dueCards });
});

// GET /api/srs/stats?deckId=xxx — % learned for a deck
router.get('/stats', async (req: AuthRequest, res: Response) => {
  const { deckId } = req.query;
  if (!deckId) {
    res.status(400).json({ success: false, error: 'Thiếu deckId' });
    return;
  }

  const deckWords = await prisma.deckWord.findMany({
    where: { deckId: String(deckId) },
    select: { wordId: true },
  });

  const total = deckWords.length;
  if (total === 0) {
    res.json({ success: true, data: { total: 0, learned: 0, percent: 0 } });
    return;
  }

  const wordIds = deckWords.map(dw => dw.wordId);

  // "learned" = repetitions >= 1 (reviewed at least once and passed)
  const learned = await prisma.sRSCard.count({
    where: {
      userId: req.userId!,
      wordId: { in: wordIds },
      repetitions: { gte: 1 },
    },
  });

  const percent = Math.round((learned / total) * 100);
  res.json({ success: true, data: { total, learned, percent } });
});

// GET /api/srs/deck-stats — stats for all user decks at once
router.get('/deck-stats', async (req: AuthRequest, res: Response) => {
  const decks = await prisma.deck.findMany({
    where: { userId: req.userId! },
    include: { words: { select: { wordId: true } } },
  });

  const results: Record<string, { total: number; learned: number; percent: number }> = {};

  for (const deck of decks) {
    const total = deck.words.length;
    if (total === 0) {
      results[deck.id] = { total: 0, learned: 0, percent: 0 };
      continue;
    }
    const wordIds = deck.words.map(w => w.wordId);
    const learned = await prisma.sRSCard.count({
      where: { userId: req.userId!, wordId: { in: wordIds }, repetitions: { gte: 1 } },
    });
    results[deck.id] = { total, learned, percent: Math.round((learned / total) * 100) };
  }

  res.json({ success: true, data: results });
});

export default router;
