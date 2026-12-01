import crypto from 'node:crypto';
import { Prisma } from '@prisma/client';
import { HttpError } from '../errors';
import { prisma } from '../prisma';

export type Rules = { amountPerPoint: number; couponThreshold: number; discountPercent: number };

// 10 EGP = 1 point by default; partial units don't earn points.
export function pointsFor(amount: number, amountPerPoint: number): number {
  return Math.floor(amount / amountPerPoint);
}

export function pointsToNextCoupon(points: number, couponThreshold: number): number {
  return Math.max(couponThreshold - points, 0);
}

export async function getRules(): Promise<Rules> {
  return prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
}

function newCouponCode(): string {
  return `LR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

// Adds a receipt and turns every full block of points into a coupon,
// all in one database transaction: either everything is saved or nothing.
export async function addReceipt(userId: number, receiptNumber: string, amount: number) {
  const rules = await getRules();
  const pointsEarned = pointsFor(amount, rules.amountPerPoint);

  return prisma.$transaction(async (tx) => {
    const exists = await tx.transaction.findUnique({ where: { receiptNumber } });
    if (exists) throw new HttpError(409, 'This receipt was already used');

    const transaction = await tx.transaction.create({
      data: { receiptNumber, amount: new Prisma.Decimal(amount), pointsEarned, userId },
    });
    await tx.user.update({ where: { id: userId }, data: { points: { increment: pointsEarned } } });

    const newCoupons = [];
    // updateMany with "points >= threshold" is atomic, so two requests at once can't spend the same points.
    while (
      (
        await tx.user.updateMany({
          where: { id: userId, points: { gte: rules.couponThreshold } },
          data: { points: { decrement: rules.couponThreshold } },
        })
      ).count === 1
    ) {
      newCoupons.push(
        await tx.coupon.create({ data: { code: newCouponCode(), discountPercent: rules.discountPercent, userId } }),
      );
    }

    const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { points: true } });
    return { transaction, pointsEarned, newCoupons, points: user.points };
  });
}

export async function redeemCoupon(code: string) {
  const coupon = await prisma.coupon.findUnique({ where: { code } });
  if (!coupon) throw new HttpError(404, 'Coupon not found');
  // Only marks it used if it is still unused, so it can't be redeemed twice.
  const { count } = await prisma.coupon.updateMany({ where: { code, usedAt: null }, data: { usedAt: new Date() } });
  if (count === 0) throw new HttpError(409, 'Coupon already used');
  return prisma.coupon.findUniqueOrThrow({ where: { code } });
}
