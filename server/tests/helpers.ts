import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/prisma';

export const app = createApp();

export async function resetDb() {
  await prisma.coupon.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.user.deleteMany();
  await prisma.settings.deleteMany();
  await prisma.settings.create({ data: { id: 1 } });
}

export async function registerCustomer(email = 'customer@example.com') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test Customer', email, password: 'password123' });
  return res.body.token as string;
}

export async function createAdminToken() {
  await prisma.user.create({
    data: {
      email: 'admin@example.com',
      name: 'Admin',
      role: 'ADMIN',
      passwordHash: await bcrypt.hash('admin12345', 10),
    },
  });
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'admin12345' });
  return res.body.token as string;
}
