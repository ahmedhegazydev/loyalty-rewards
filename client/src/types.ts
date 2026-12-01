export type Role = 'CUSTOMER' | 'ADMIN';

export type User = { id: number; email: string; name: string; role: Role; points: number };

export type Rules = { amountPerPoint: number; couponThreshold: number; discountPercent: number };

export type Me = { user: User; rules: Rules; pointsToNextCoupon: number };

export type Transaction = { id: number; receiptNumber: string; amount: number; pointsEarned: number; createdAt: string };

export type Coupon = { id: number; code: string; discountPercent: number; usedAt: string | null; createdAt: string };

export type AuthResponse = { token: string; user: User };

export type AddReceiptResponse = {
  pointsEarned: number;
  points: number;
  newCoupons: Coupon[];
  transaction: Transaction;
};

export type AdminUser = User & { createdAt: string; _count: { transactions: number; coupons: number } };
