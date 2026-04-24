import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';

const router = Router();

function signToken(userId: string) {
  return jwt.sign({ userId }, process.env.JWT_SECRET!, { expiresIn: '30d' });
}

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
  const { email, username, password, displayName } = req.body;

  if (!email || !username || !password) {
    res.status(400).json({ success: false, error: 'email, username, password required' });
    return;
  }

  const exists = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
  });
  if (exists) {
    res.status(409).json({ success: false, error: 'Email hoặc username đã tồn tại' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, username, passwordHash, displayName },
    select: { id: true, email: true, username: true, displayName: true },
  });

  // Tạo progress record mặc định
  await prisma.userProgress.create({ data: { userId: user.id } });

  res.status(201).json({ success: true, data: { token: signToken(user.id), user } });
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    res.status(401).json({ success: false, error: 'Email hoặc mật khẩu không đúng' });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ success: false, error: 'Email hoặc mật khẩu không đúng' });
    return;
  }

  const { passwordHash: _, ...userSafe } = user;
  res.json({ success: true, data: { token: signToken(user.id), user: userSafe } });
});

// GET /api/auth/me
router.get('/me', async (req: Request, res: Response) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return;
  }
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET!) as { userId: string };
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, username: true, displayName: true, avatarUrl: true, isPremium: true },
    });
    res.json({ success: true, data: user });
  } catch {
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
});

// PATCH /api/auth/profile
router.patch('/profile', async (req: Request, res: Response) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) { res.status(401).json({ success: false, error: 'Unauthorized' }); return; }
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET!) as { userId: string };
    const { displayName, username, avatarUrl } = req.body;
    const user = await prisma.user.update({
      where: { id: payload.userId },
      data: {
        ...(displayName !== undefined && { displayName: displayName.trim() }),
        ...(username !== undefined && { username: username.trim() }),
        ...(avatarUrl !== undefined && { avatarUrl }),
      },
      select: { id: true, email: true, username: true, displayName: true, avatarUrl: true, isPremium: true, createdAt: true },
    });
    res.json({ success: true, data: user });
  } catch {
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
});

// PATCH /api/auth/change-password
router.patch('/change-password', async (req: Request, res: Response) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) { res.status(401).json({ success: false, error: 'Unauthorized' }); return; }
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET!) as { userId: string };
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      res.status(400).json({ success: false, error: 'Thiếu mật khẩu' }); return;
    }
    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user) { res.status(404).json({ success: false, error: 'User not found' }); return; }
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) { res.status(400).json({ success: false, error: 'Mật khẩu hiện tại không đúng' }); return; }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id: payload.userId }, data: { passwordHash } });
    res.json({ success: true });
  } catch {
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
});

// PATCH /api/auth/push-token
router.patch('/push-token', async (req: Request, res: Response) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) { res.status(401).json({ success: false, error: 'Unauthorized' }); return; }
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET!) as { userId: string };
    await prisma.user.update({ where: { id: payload.userId }, data: { pushToken: req.body.pushToken } });
    res.json({ success: true });
  } catch {
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
});

export default router;
