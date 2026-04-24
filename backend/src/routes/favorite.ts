import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();
router.use(requireAuth);

// GET /api/favorites
router.get('/', async (req: AuthRequest, res: Response) => {
  const favorites = await prisma.favorite.findMany({
    where: { userId: req.userId! },
    include: {
      word: {
        select: {
          id: true, hanzi: true, pinyin: true,
          vietnamese: true, hskLevel: true, strokeCount: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: favorites });
});

// POST /api/favorites
router.post('/', async (req: AuthRequest, res: Response) => {
  const { wordId } = req.body;
  const fav = await prisma.favorite.upsert({
    where: { userId_wordId: { userId: req.userId!, wordId } },
    create: { userId: req.userId!, wordId },
    update: {},
  });
  res.status(201).json({ success: true, data: fav });
});

// DELETE /api/favorites/:wordId
router.delete('/:wordId', async (req: AuthRequest, res: Response) => {
  await prisma.favorite.deleteMany({
    where: { userId: req.userId!, wordId: req.params.wordId },
  });
  res.json({ success: true });
});

export default router;
