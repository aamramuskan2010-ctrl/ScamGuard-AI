import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { config } from '../config.js';
import { getStore, type ScanRecord } from '../db/index.js';
import { HttpError } from '../lib/errors.js';
import { parseWith } from '../lib/validate.js';
import { analyzeContent } from '../services/analysis/analyze.js';
import { extractTextFromImage } from '../services/ocr.js';
import { maskSensitive, previewOf } from '../services/analysis/text.js';
import { rateLimit } from '../middleware/security.js';
import type { AnalysisReport, Language, ScanKind } from '../types.js';

const router = Router();

const scanLimiter = rateLimit({ max: config.rateLimits.scanPer15Min, windowMs: 15 * 60_000, scope: 'scan' });

const languageSchema = z.enum(['en', 'hi', 'te']).optional();
const MAX_TEXT = config.maxInputChars;

const textScanSchema = z.object({
  text: z.string().min(2, 'Please provide some content to analyse.').max(MAX_TEXT + 2000),
  language: languageSchema,
  channel: z.string().max(60).optional(),
  offerType: z.string().max(60).optional(),
  enableAi: z.boolean().optional(),
});

const emailJsonSchema = z.object({
  emailRaw: z.string().min(5, 'Paste the full email including headers.').max(config.ocr.maxEmailBytes),
  text: z.string().max(MAX_TEXT).optional(),
  language: languageSchema,
  enableAi: z.boolean().optional(),
});

const emailUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.ocr.maxEmailBytes, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ok = /\.eml$/i.test(file.originalname) || file.mimetype === 'message/rfc822';
    if (!ok) {
      cb(new Error('Only .eml email files can be uploaded. Paste the message or attach a .eml file.'));
      return;
    }
    cb(null, true);
  },
});

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.ocr.maxImageBytes, files: 1 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      cb(new Error('Only PNG, JPEG or WebP screenshots are accepted.'));
      return;
    }
    // Verify the magic bytes rather than trusting the declared MIME type.
    cb(null, true);
  },
});

function isImageBuffer(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  const png = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const jpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const webp = buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
  return png || jpg || webp;
}

function inputHash(text: string): string {
  return crypto.createHash('sha256').update(text.trim().toLowerCase()).digest('hex');
}

async function persist(
  report: AnalysisReport,
  req: { user?: import('../db/index.js').UserRecord; body?: unknown },
  originalText: string,
  storeContentOverride?: boolean,
): Promise<void> {
  const userId = req.user?.id;
  if (!userId) return;
  const storeContent = storeContentOverride ?? req.user?.storeContent ?? true;
  const store = await getStore();
  const record: ScanRecord = {
    id: report.id,
    userId,
    kind: report.kind,
    inputHash: inputHash(originalText),
    // Even when storage is enabled, never persist raw secrets. The full report is
    // stored only when the user has opted in, and previews are always masked.
    inputPreview: storeContent ? maskSensitive(previewOf(originalText, 180)) : '[content not stored — privacy mode]',
    riskScore: report.riskScore,
    riskLevel: report.riskLevel,
    verdict: report.verdict,
    language: report.language,
    aiStatus: report.ai.status,
    techniques: report.techniques.map((t) => ({ name: t.name })),
    report: storeContent ? report : { ...report, inputPreview: '[content not stored — privacy mode]' },
    createdAt: report.createdAt,
  };
  await store.insertScan(record);
}

function publicReport(report: AnalysisReport): AnalysisReport {
  return report;
}

async function runScan(
  kind: ScanKind,
  text: string,
  input: {
    language?: Language;
    enableAi?: boolean;
    emailRaw?: string;
    ocr?: { engine: string; confidence: number | null; charCount: number };
    storeContentOverride?: boolean;
  },
  originalText: string,
  req: { user?: import('../db/index.js').UserRecord },
) {
  const report = await analyzeContent({
    kind,
    text,
    language: input.language,
    enableAi: input.enableAi,
    emailRaw: input.emailRaw,
    ocr: input.ocr,
    channel: undefined,
  });
  await persist(report, req, originalText, input.storeContentOverride);
  return publicReport(report);
}

router.post('/message', scanLimiter, async (req, res, next) => {
  try {
    const body = parseWith(textScanSchema, req.body);
    const report = await runScan('message', body.text, { language: body.language, enableAi: body.enableAi }, body.text, req);
    res.json({ report });
  } catch (err) {
    next(err);
  }
});

router.post('/url', scanLimiter, async (req, res, next) => {
  try {
    const body = parseWith(
      z.object({
        text: z.string().min(3, 'Enter a web address.').max(2048),
        language: languageSchema,
        enableAi: z.boolean().optional(),
      }),
      req.body,
    );
    const report = await runScan('url', body.text, { language: body.language, enableAi: body.enableAi }, body.text, req);
    res.json({ report });
  } catch (err) {
    next(err);
  }
});

router.post('/offer', scanLimiter, async (req, res, next) => {
  try {
    const body = parseWith(textScanSchema, req.body);
    const report = await runScan('offer', body.text, { language: body.language, enableAi: body.enableAi }, body.text, req);
    res.json({ report });
  } catch (err) {
    next(err);
  }
});

router.post('/email', scanLimiter, emailUpload.single('file'), async (req, res, next) => {
  try {
    if (req.file) {
      if (req.file.size > config.ocr.maxEmailBytes) {
        throw new HttpError(413, 'FILE_TOO_LARGE', 'Email files must be smaller than 1 MB.');
      }
      const raw = req.file.buffer.toString('utf8');
      if (!raw.trim()) throw new HttpError(400, 'EMPTY_FILE', 'The uploaded email file appears to be empty.');
      const lang = (req.body?.language as Language | undefined) ?? undefined;
      const report = await runScan('email', raw, { language: lang, emailRaw: raw }, raw, req);
      res.json({ report });
      return;
    }
    const body = parseWith(emailJsonSchema, req.body);
    const report = await runScan(
      'email',
      body.text ?? body.emailRaw,
      { language: body.language, enableAi: body.enableAi, emailRaw: body.emailRaw },
      body.emailRaw,
      req,
    );
    res.json({ report });
  } catch (err) {
    next(err);
  }
});

router.post('/screenshot', scanLimiter, imageUpload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new HttpError(400, 'IMAGE_REQUIRED', 'Attach a screenshot to analyse.');
    }
    if (!isImageBuffer(req.file.buffer)) {
      throw new HttpError(400, 'INVALID_IMAGE', 'The uploaded file is not a valid PNG, JPEG or WebP image.');
    }
    const ocr = await extractTextFromImage(req.file.buffer, req.file.mimetype);
    const lang = (req.body?.language as Language | undefined) ?? undefined;
    const report = await runScan(
      'screenshot',
      ocr.text,
      {
        language: lang,
        ocr: { engine: ocr.engine, confidence: ocr.confidence, charCount: ocr.text.length },
      },
      ocr.text,
      req,
    );
    res.json({ report });
  } catch (err) {
    next(err);
  }
});

export default router;
