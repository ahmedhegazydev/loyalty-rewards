import request from 'supertest';
import { prisma } from '../src/prisma';
import { app, createAdminToken, registerCustomer, resetDb } from './helpers';

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('auth', () => {
  it('registers, then refuses the same email with 409', async () => {
    const first = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Sara', email: 'Sara@Example.com', password: 'password123' });
    expect(first.status).toBe(201);
    expect(first.body.user).toMatchObject({ email: 'sara@example.com', role: 'CUSTOMER', points: 0 });
    expect(first.body.user.passwordHash).toBeUndefined();

    const again = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Sara', email: 'sara@example.com', password: 'password123' });
    expect(again.status).toBe(409);
  });

  it('rejects a short password with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Sara', email: 'a@b.com', password: '123' });
    expect(res.status).toBe(400);
  });

  it('logs in with the right password and refuses a wrong one', async () => {
    await registerCustomer('ali@example.com');
    const ok = await request(app).post('/api/auth/login').send({ email: 'ali@example.com', password: 'password123' });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toEqual(expect.any(String));

    const wrong = await request(app).post('/api/auth/login').send({ email: 'ali@example.com', password: 'nope-nope' });
    expect(wrong.status).toBe(401);
  });

  it('needs a token for /api/me', async () => {
    expect((await request(app).get('/api/me')).status).toBe(401);
    expect((await request(app).get('/api/me').set('Authorization', 'Bearer not-a-token')).status).toBe(401);
  });
});

describe('receipts and points', () => {
  it('adds points and refuses the same receipt twice', async () => {
    const token = await registerCustomer();
    const auth = { Authorization: `Bearer ${token}` };

    const first = await request(app).post('/api/transactions').set(auth).send({ receiptNumber: 't0401', amount: 255 });
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({ pointsEarned: 25, points: 25, newCoupons: [] });

    const duplicate = await request(app).post('/api/transactions').set(auth).send({ receiptNumber: 'T0401', amount: 255 });
    expect(duplicate.status).toBe(409);

    const me = await request(app).get('/api/me').set(auth);
    expect(me.body).toMatchObject({ user: { points: 25 }, pointsToNextCoupon: 75 });
  });

  it('turns 100 points into a 10% coupon and keeps the rest', async () => {
    const token = await registerCustomer();
    const auth = { Authorization: `Bearer ${token}` };

    const res = await request(app).post('/api/transactions').set(auth).send({ receiptNumber: 'BIG-1', amount: 1230 });
    expect(res.body.pointsEarned).toBe(123);
    expect(res.body.points).toBe(23);
    expect(res.body.newCoupons).toHaveLength(1);
    expect(res.body.newCoupons[0]).toMatchObject({ discountPercent: 10, usedAt: null });

    const coupons = await request(app).get('/api/coupons').set(auth);
    expect(coupons.body).toHaveLength(1);
  });

  it('gives one coupon per full 100 points', async () => {
    const token = await registerCustomer();
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({ receiptNumber: 'HUGE-1', amount: 2500 });
    expect(res.body.newCoupons).toHaveLength(2);
    expect(res.body.points).toBe(50);
  });

  it('saves only one of two requests with the same receipt sent at the same time', async () => {
    const token = await registerCustomer();
    const send = () =>
      request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${token}`)
        .send({ receiptNumber: 'RACE-1', amount: 100 });
    const statuses = (await Promise.all([send(), send()])).map((r) => r.status).sort();
    expect(statuses).toEqual([201, 409]);
    expect(await prisma.transaction.count()).toBe(1);
  });

  it('rejects a negative amount', async () => {
    const token = await registerCustomer();
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({ receiptNumber: 'NEG-1', amount: -5 });
    expect(res.status).toBe(400);
  });
});

describe('admin', () => {
  it('is forbidden for customers', async () => {
    const token = await registerCustomer();
    const res = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('lists users and changes the rules', async () => {
    await registerCustomer();
    const token = await createAdminToken();
    const auth = { Authorization: `Bearer ${token}` };

    const users = await request(app).get('/api/admin/users').set(auth);
    expect(users.status).toBe(200);
    expect(users.body).toHaveLength(2);

    const settings = await request(app)
      .put('/api/admin/settings')
      .set(auth)
      .send({ amountPerPoint: 5, couponThreshold: 50, discountPercent: 15 });
    expect(settings.body).toMatchObject({ amountPerPoint: 5, couponThreshold: 50, discountPercent: 15 });
  });

  it('redeems a coupon once', async () => {
    const customer = await registerCustomer();
    const created = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${customer}`)
      .send({ receiptNumber: 'C-1', amount: 1000 });
    const code = created.body.newCoupons[0].code;

    const admin = { Authorization: `Bearer ${await createAdminToken()}` };
    const first = await request(app).post('/api/admin/coupons/redeem').set(admin).send({ code });
    expect(first.status).toBe(200);
    expect(first.body.usedAt).not.toBeNull();

    const second = await request(app).post('/api/admin/coupons/redeem').set(admin).send({ code });
    expect(second.status).toBe(409);
  });
});
