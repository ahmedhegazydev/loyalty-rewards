import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma';
import { addReceipt } from '../services/loyalty';

const receiptBody = z.object({
  receiptNumber: z.string().trim().min(3, 'Receipt number is too short').max(40).transform((r) => r.toUpperCase()),
  amount: z.number().positive('Amount must be more than 0').max(1_000_000),
});

export const transactionsRouter = Router();

transactionsRouter.get('/', async (req, res) => {
  const transactions = await prisma.transaction.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
  });
  res.json(transactions.map((t) => ({ ...t, amount: Number(t.amount) })));
});

transactionsRouter.post('/', async (req, res) => {
  const { receiptNumber, amount } = receiptBody.parse(req.body);
  const result = await addReceipt(req.user!.id, receiptNumber, amount);
  res.status(201).json({
    pointsEarned: result.pointsEarned,
    points: result.points,
    newCoupons: result.newCoupons,
    transaction: { ...result.transaction, amount: Number(result.transaction.amount) },
  });
});
