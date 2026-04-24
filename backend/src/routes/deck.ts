import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();
router.use(requireAuth);

// GET /api/decks
router.get('/', async (req: AuthRequest, res: Response) => {
  const decks = await prisma.deck.findMany({
    where: { userId: req.userId! },
    include: {
      _count: { select: { words: true } },
      words: { select: { wordId: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });

  const results = await Promise.all(decks.map(async deck => {
    const wordIds = deck.words.map(w => w.wordId);
    const learned = wordIds.length > 0
      ? await prisma.sRSCard.count({
          where: { userId: req.userId!, wordId: { in: wordIds }, repetitions: { gte: 1 } },
        })
      : 0;
    const { words: _words, ...rest } = deck;
    return { ...rest, learnedCount: learned };
  }));

  res.json({ success: true, data: results });
});

// POST /api/decks
router.post('/', async (req: AuthRequest, res: Response) => {
  const { name, description, color, icon } = req.body;
  if (!name?.trim()) {
    res.status(400).json({ success: false, error: 'Tên deck không được trống' });
    return;
  }
  const deck = await prisma.deck.create({
    data: { userId: req.userId!, name, description, color, icon },
  });
  res.status(201).json({ success: true, data: deck });
});

// GET /api/decks/:id
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const deckId = String(req.params.id);
  const deck = await prisma.deck.findFirst({
    where: { id: deckId, userId: req.userId! },
    include: {
      words: {
        include: {
          word: {
            select: {
              id: true, hanzi: true, pinyin: true,
              vietnamese: true, hskLevel: true, strokeCount: true,
            },
          },
        },
        orderBy: { addedAt: 'desc' },
      },
    },
  });

  if (!deck) {
    res.status(404).json({ success: false, error: 'Không tìm thấy deck' });
    return;
  }
  res.json({ success: true, data: deck });
});

// PATCH /api/decks/:id
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  const { name, description, color, icon } = req.body;
  const deck = await prisma.deck.updateMany({
    where: { id: String(req.params.id), userId: req.userId! },
    data: { name, description, color, icon },
  });
  if (!deck.count) {
    res.status(404).json({ success: false, error: 'Không tìm thấy deck' });
    return;
  }
  res.json({ success: true });
});

// DELETE /api/decks/:id
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  await prisma.deck.deleteMany({ where: { id: String(req.params.id), userId: req.userId! } });
  res.json({ success: true });
});

// POST /api/decks/:id/words — thêm từ vào deck
router.post('/:id/words', async (req: AuthRequest, res: Response) => {
  const { wordId, note } = req.body;
  const deck = await prisma.deck.findFirst({ where: { id: String(req.params.id), userId: req.userId! } });
  if (!deck) { res.status(404).json({ success: false, error: 'Không tìm thấy deck' }); return; }

  const entry = await prisma.deckWord.upsert({
    where: { deckId_wordId: { deckId: deck.id, wordId } },
    create: { deckId: deck.id, wordId, note },
    update: { note },
  });
  res.status(201).json({ success: true, data: entry });
});

// DELETE /api/decks/:id/words/:wordId
router.delete('/:id/words/:wordId', async (req: AuthRequest, res: Response) => {
  await prisma.deckWord.deleteMany({
    where: { deckId: String(req.params.id), wordId: String(req.params.wordId) },
  });
  res.json({ success: true });
});

export default router;
