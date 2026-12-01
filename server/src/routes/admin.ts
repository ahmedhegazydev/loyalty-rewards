import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { getRules, redeemCoupon } from '../services/loyalty';

const settingsBody = z.object({
  amountPerPoint: z.number().int().min(1).max(10_000),
  couponThreshold: z.number().int().min(1).max(100_000),
  discountPercent: z.number().int().min(1).max(100),
});

const redeemBody = z.object({ code: z.string().trim().toUpperCase().min(1) });

export const adminRouter = Router();

adminRouter.get('/users', async (_req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      points: true,
      createdAt: true,
      _count: { select: { transactions: true, coupons: true } },
    },
  });
  res.json(users);
});

adminRouter.get('/settings', async (_req, res) => {
  res.json(await getRules());
});

adminRouter.put('/settings', async (req, res) => {
  const data = settingsBody.parse(req.body);
  res.json(await prisma.settings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } }));
});

// The cashier checks a coupon at the till and marks it used.
adminRouter.post('/coupons/redeem', async (req, res) => {
  const { code } = redeemBody.parse(req.body);
  res.json(await redeemCoupon(code));
});
