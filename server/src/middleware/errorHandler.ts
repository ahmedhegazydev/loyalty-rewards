import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { HttpError } from '../errors';

// Express 5 sends errors thrown in async handlers here automatically.
export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }
  if (error instanceof ZodError) {
    return res.status(400).json({ error: 'Invalid request', details: error.issues.map((i) => i.message) });
  }
  // P2002 = a UNIQUE constraint refused the row (e.g. same receipt or email twice).
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    return res.status(409).json({ error: 'Already exists' });
  }
  console.error(error);
  return res.status(500).json({ error: 'Something went wrong' });
}
