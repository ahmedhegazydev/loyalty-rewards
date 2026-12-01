import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { config } from './config';
import { requireAdmin, requireAuth } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import { adminRouter } from './routes/admin';
import { authRouter } from './routes/auth';
import { couponsRouter } from './routes/coupons';
import { meRouter } from './routes/me';
import { transactionsRouter } from './routes/transactions';

// Building the app apart from listen() lets Supertest call it without opening a port.
export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigins }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.use('/api/auth', authRouter);
  app.use('/api/me', requireAuth, meRouter);
  app.use('/api/transactions', requireAuth, transactionsRouter);
  app.use('/api/coupons', requireAuth, couponsRouter);
  app.use('/api/admin', requireAuth, requireAdmin, adminRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });
  app.use(errorHandler);
  return app;
}
