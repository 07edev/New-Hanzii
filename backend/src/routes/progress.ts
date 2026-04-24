import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();
router.use(requireAuth);

// GET /api/progress — lấy toàn bộ progress + quiz history
router.get('/', async (req: AuthRequest, res: Response) => {
  const [progress, quizHistory] = await Promise.all([
    prisma.userProgress.findUnique({ where: { userId: req.userId! } }),
    prisma.quizResult.findMany({
      where: { userId: req.userId! },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
  ]);
  res.json({ success: true, data: { progress, quizHistory } });
});

// POST /api/progress/quiz — ghi nhận kết quả quiz
router.post('/quiz', async (req: AuthRequest, res: Response) => {
  const { category, categoryName, score, total, timeTaken } = req.body;
  const percentage = Math.round((score / total) * 100);

  const result = await prisma.quizResult.create({
    data: { userId: req.userId!, category, categoryName, score, total, percentage, timeTaken },
  });

  await updateStreak(req.userId!);
  res.status(201).json({ success: true, data: result });
});

// POST /api/progress/search — ghi nhận tra cứu
router.post('/search', async (req: AuthRequest, res: Response) => {
  const { query, wordId } = req.body;

  await Promise.all([
    prisma.searchHistory.create({ data: { userId: req.userId!, query } }),
    wordId
      ? prisma.userProgress.update({
          where: { userId: req.userId! },
          data: { wordsLearned: { push: wordId } },
        }).catch(() => {})
      : Promise.resolve(),
  ]);

  await updateStreak(req.userId!);
  res.json({ success: true });
});

// PATCH /api/progress/study-time — cập nhật thời gian học
router.patch('/study-time', async (req: AuthRequest, res: Response) => {
  const { minutes } = req.body;
  if (!minutes || minutes <= 0) { res.status(400).json({ success: false, error: 'minutes required' }); return; }

  await prisma.userProgress.update({
    where: { userId: req.userId! },
    data: { totalStudyMins: { increment: minutes } },
  });
  res.json({ success: true });
});

// GET /api/progress/srs/due — lấy các thẻ SRS đến hạn ôn
router.get('/srs/due', async (req: AuthRequest, res: Response) => {
  const cards = await prisma.sRSCard.findMany({
    where: { userId: req.userId!, dueDate: { lte: new Date() } },
    include: {
      word: {
        select: {
          id: true, hanzi: true, pinyin: true,
          vietnamese: true, english: true, hskLevel: true,
        },
      },
    },
    orderBy: { dueDate: 'asc' },
    take: 20,
  });
  res.json({ success: true, data: cards });
});

// POST /api/progress/srs/review — ghi nhận kết quả ôn 1 thẻ SRS
// quality: 0=blackout, 1=wrong, 2=wrong+hint, 3=correct+hard, 4=correct, 5=perfect
router.post('/srs/review', async (req: AuthRequest, res: Response) => {
  const { cardId, quality } = req.body; // quality 0–5

  const card = await prisma.sRSCard.findFirst({
    where: { id: cardId, userId: req.userId! },
  });
  if (!card) { res.status(404).json({ success: false, error: 'Card not found' }); return; }

  const updated = sm2(card.repetitions, card.easeFactor, card.interval, quality);

  await prisma.sRSCard.update({
    where: { id: cardId },
    data: {
      repetitions: updated.repetitions,
      easeFactor: updated.easeFactor,
      interval: updated.interval,
      dueDate: updated.dueDate,
      lastReviewed: new Date(),
    },
  });

  res.json({ success: true, data: updated });
});

// POST /api/progress/srs/add — thêm từ vào SRS
router.post('/srs/add', async (req: AuthRequest, res: Response) => {
  const { wordId } = req.body;
  const card = await prisma.sRSCard.upsert({
    where: { userId_wordId: { userId: req.userId!, wordId } },
    create: { userId: req.userId!, wordId },
    update: {},
  });
  res.status(201).json({ success: true, data: card });
});

// ─── SM-2 Algorithm ───────────────────────────────────────────────────────────
function sm2(
  repetitions: number,
  easeFactor: number,
  interval: number,
  quality: number // 0–5
) {
  let newRep = repetitions;
  let newEF = easeFactor;
  let newInterval = interval;

  if (quality >= 3) {
    if (newRep === 0) newInterval = 1;
    else if (newRep === 1) newInterval = 6;
    else newInterval = Math.round(interval * newEF);
    newRep += 1;
  } else {
    newRep = 0;
    newInterval = 1;
  }

  newEF = Math.max(1.3, newEF + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + newInterval);

  return { repetitions: newRep, easeFactor: newEF, interval: newInterval, dueDate };
}

// ─── Helper ───────────────────────────────────────────────────────────────────
async function updateStreak(userId: string) {
  const progress = await prisma.userProgress.findUnique({ where: { userId } });
  if (!progress) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().split('T')[0];

  if (progress.weeklyStudyDays.includes(todayStr)) return;

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const lastDate = progress.lastStudyDate;
  const lastStr = lastDate ? new Date(lastDate).toISOString().split('T')[0] : null;

  let newStreak = progress.streakDays;
  if (!lastStr || lastStr === yesterday.toISOString().split('T')[0]) {
    newStreak += 1;
  } else if (lastStr !== todayStr) {
    newStreak = 1;
  }

  const weeklyDays = [...progress.weeklyStudyDays, todayStr].slice(-7);

  await prisma.userProgress.update({
    where: { userId },
    data: {
      streakDays: newStreak,
      longestStreak: Math.max(progress.longestStreak, newStreak),
      lastStudyDate: new Date(),
      weeklyStudyDays: weeklyDays,
    },
  });
}

export default router;
