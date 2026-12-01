import { Router } from 'express';
import { prisma } from '../prisma';

export const couponsRouter = Router();

couponsRouter.get('/', async (req, res) => {
  const coupons = await prisma.coupon.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' } });
  res.json(coupons);
});
