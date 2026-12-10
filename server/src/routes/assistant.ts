import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { parseWith } from '../lib/validate.js';
import { rateLimit } from '../middleware/security.js';
import { assistantRespond } from '../services/assistant.js';

const router = Router();

const limiter = rateLimit({ max: config.rateLimits.assistantPer15Min, windowMs: 15 * 60_000, scope: 'assistant' });

const bodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().min(1, 'Message cannot be empty.').max(4000),
      }),
    )
    .min(1, 'Send a message to start.')
    .max(20),
  locale: z.enum(['en', 'hi', 'te']).default('en'),
});

router.post('/', limiter, async (req, res, next) => {
  try {
    const body = parseWith(bodySchema, req.body);
    const lastUser = [...body.messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) throw new Error('At least one user message is required.');
    const reply = await assistantRespond({ messages: body.messages, locale: body.locale });
    res.json(reply);
  } catch (err) {
    next(err);
  }
});

export default router;
