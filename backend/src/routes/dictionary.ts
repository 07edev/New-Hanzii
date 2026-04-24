import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';

const router = Router();

// GET /api/dictionary/search?q=&hsk=&limit=20&offset=0
router.get('/search', async (req: Request, res: Response) => {
  const { q = '', hsk, limit = '20', offset = '0' } = req.query as Record<string, string>;

  if (!q.trim()) {
    res.status(400).json({ success: false, error: 'Query required' });
    return;
  }

  const take = Math.min(parseInt(limit), 50);
  const skip = parseInt(offset);
  const search = q.trim();

  const where: any = {
    OR: [
      { hanzi: { contains: search } },
      { hanziTraditional: { contains: search } },
      { pinyin: { contains: search, mode: 'insensitive' } },
      { pinyinNumeric: { contains: search, mode: 'insensitive' } },
      { vietnamese: { contains: search, mode: 'insensitive' } },
      { english: { contains: search, mode: 'insensitive' } },
    ],
  };

  if (hsk) where.hskLevel = parseInt(hsk);

  const [words, total] = await Promise.all([
    prisma.word.findMany({
      where,
      take,
      skip,
      orderBy: [{ frequency: 'asc' }, { hanzi: 'asc' }],
      select: {
        id: true, hanzi: true, hanziTraditional: true,
        pinyin: true, vietnamese: true, english: true,
        hskLevel: true, strokeCount: true, radical: true,
        partOfSpeech: true,
      },
    }),
    prisma.word.count({ where }),
  ]);

  res.json({ success: true, data: { words, total, limit: take, offset: skip } });
});

// GET /api/dictionary/word/:id
router.get('/word/:id', async (req: Request, res: Response) => {
  const word = await prisma.word.findUnique({
    where: { id: req.params.id },
    include: { examples: { take: 5 } },
  });

  if (!word) {
    res.status(404).json({ success: false, error: 'Không tìm thấy từ' });
    return;
  }

  res.json({ success: true, data: word });
});

// GET /api/dictionary/hsk/:level — lấy danh sách từ theo cấp HSK
router.get('/hsk/:level', async (req: Request, res: Response) => {
  const level = parseInt(req.params.level);
  if (level < 1 || level > 9) {
    res.status(400).json({ success: false, error: 'HSK level phải từ 1-9' });
    return;
  }

  const { limit = '50', offset = '0' } = req.query as Record<string, string>;

  const words = await prisma.word.findMany({
    where: { hskLevel: level },
    take: Math.min(parseInt(limit), 100),
    skip: parseInt(offset),
    orderBy: { frequency: 'asc' },
    select: {
      id: true, hanzi: true, pinyin: true,
      vietnamese: true, strokeCount: true, hskLevel: true,
    },
  });

  res.json({ success: true, data: words });
});

// GET /api/dictionary/radical/:radical
router.get('/radical/:radical', async (req: Request, res: Response) => {
  const words = await prisma.word.findMany({
    where: { radical: req.params.radical },
    take: 50,
    orderBy: { frequency: 'asc' },
    select: { id: true, hanzi: true, pinyin: true, vietnamese: true, hskLevel: true },
  });

  res.json({ success: true, data: words });
});

export default router;
