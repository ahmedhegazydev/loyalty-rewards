import { Router } from 'express';
import { prisma } from '../prisma';
import { getRules, pointsToNextCoupon } from '../services/loyalty';

export const meRouter = Router();

meRouter.get('/', async (req, res) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: req.user!.id },
    select: { id: true, email: true, name: true, role: true, points: true },
  });
  const rules = await getRules();
  res.json({ user, rules, pointsToNextCoupon: pointsToNextCoupon(user.points, rules.couponThreshold) });
});
