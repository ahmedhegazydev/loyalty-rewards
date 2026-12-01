import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { HttpError } from '../errors';
import { signToken } from '../middleware/auth';
import { prisma } from '../prisma';

const registerBody = z.object({
  name: z.string().trim().min(2, 'Name is too short'),
  email: z.email('Invalid email').transform((e) => e.toLowerCase()),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const loginBody = z.object({
  email: z.string().transform((e) => e.trim().toLowerCase()),
  password: z.string(),
});

const publicUser = { id: true, email: true, name: true, role: true, points: true } as const;

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const { name, email, password } = registerBody.parse(req.body);
  if (await prisma.user.findUnique({ where: { email } })) throw new HttpError(409, 'Email already registered');

  const user = await prisma.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 10) },
    select: publicUser,
  });
  res.status(201).json({ token: signToken(user), user });
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = loginBody.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  // Same message for "no such email" and "wrong password", so attackers can't probe emails.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Wrong email or password');
  }
  const { passwordHash: _hidden, createdAt: _created, ...safe } = user;
  res.json({ token: signToken(user), user: safe });
});
