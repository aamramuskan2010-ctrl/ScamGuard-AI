import type { z } from 'zod';
import { HttpError } from './errors.js';

export function parseWith<T extends z.ZodTypeAny>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    const details = result.error.issues.slice(0, 6).map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    throw new HttpError(400, 'VALIDATION_ERROR', details[0]?.message ?? 'Invalid input.', details);
  }
  return result.data;
}

export function clientIp(req: { ip?: string; headers: Record<string, unknown> }): string {
  return req.ip ?? (typeof req.headers['x-forwarded-for'] === 'string' ? req.headers['x-forwarded-for'].split(',')[0]! : 'unknown');
}
