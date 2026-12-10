import { Router } from 'express';
import { z } from 'zod';
import { getStore } from '../db/index.js';
import { HttpError } from '../lib/errors.js';
import { parseWith } from '../lib/validate.js';
import { requireAuth } from '../services/auth.js';
import { isReportId } from '../services/analysis/analyze.js';
import { buildReportPdf } from '../services/pdf.js';
import type { AnalysisReport, RiskLevel, ScanKind } from '../types.js';

const router = Router();

const listQuery = z.object({
  q: z.string().trim().max(120).optional(),
  kind: z.enum(['message', 'url', 'email', 'offer', 'screenshot']).optional(),
  risk: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

router.get('/', async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const query = parseWith(listQuery, req.query);
    const store = await getStore();
    const result = await store.listScans(user.id, {
      q: query.q,
      kind: query.kind as ScanKind | undefined,
      risk: query.risk as RiskLevel | undefined,
      page: query.page,
      pageSize: query.pageSize,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/stats', async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const store = await getStore();
    const stats = await store.stats(user.id);
    res.json({ stats });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const id = req.params.id;
    if (!isReportId(id)) throw new HttpError(400, 'INVALID_ID', 'Invalid report identifier.');
    const store = await getStore();
    const scan = await store.getScan(id, user.id);
    if (!scan) throw new HttpError(404, 'SCAN_NOT_FOUND', 'That report could not be found.');
    res.json({ report: scan.report as AnalysisReport });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const id = req.params.id;
    if (!isReportId(id)) throw new HttpError(400, 'INVALID_ID', 'Invalid report identifier.');
    const store = await getStore();
    const removed = await store.deleteScan(id, user.id);
    if (!removed) throw new HttpError(404, 'SCAN_NOT_FOUND', 'That report could not be found.');
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const store = await getStore();
    const removed = await store.deleteAllScans(user.id);
    res.json({ ok: true, removed });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/export/json', async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const id = req.params.id;
    if (!isReportId(id)) throw new HttpError(400, 'INVALID_ID', 'Invalid report identifier.');
    const store = await getStore();
    const scan = await store.getScan(id, user.id);
    if (!scan) throw new HttpError(404, 'SCAN_NOT_FOUND', 'That report could not be found.');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="scamguard-${id.slice(0, 8)}.json"`);
    res.send(JSON.stringify(scan.report, null, 2));
  } catch (err) {
    next(err);
  }
});

router.get('/:id/export/pdf', async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const id = req.params.id;
    if (!isReportId(id)) throw new HttpError(400, 'INVALID_ID', 'Invalid report identifier.');
    const store = await getStore();
    const scan = await store.getScan(id, user.id);
    if (!scan) throw new HttpError(404, 'SCAN_NOT_FOUND', 'That report could not be found.');
    const pdf = await buildReportPdf(scan.report as AnalysisReport);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="scamguard-${id.slice(0, 8)}.pdf"`);
    res.setHeader('Content-Length', String(pdf.length));
    res.end(pdf);
  } catch (err) {
    next(err);
  }
});

export default router;
