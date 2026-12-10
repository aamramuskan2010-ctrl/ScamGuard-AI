import fs from 'node:fs';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { AnalysisReport } from '../types.js';

const NAVY = rgb(0.05, 0.08, 0.17);
const BLUE = rgb(0.12, 0.42, 0.95);
const VIOLET = rgb(0.45, 0.3, 0.9);
const GREY = rgb(0.36, 0.4, 0.48);
const RED = rgb(0.78, 0.15, 0.24);
const AMBER = rgb(0.8, 0.5, 0.05);
const GREEN = rgb(0.1, 0.55, 0.35);
const LIGHT = rgb(0.94, 0.96, 0.99);

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 46;
const CONTENT_W = PAGE_W - MARGIN * 2;

function riskColor(level: string) {
  if (level === 'critical') return RED;
  if (level === 'high') return rgb(0.85, 0.3, 0.15);
  if (level === 'medium') return AMBER;
  return GREEN;
}

function sanitize(text: string, unicode: boolean): string {
  if (unicode) return text;
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x00-\xFF]/g, '?');
}

function findIndicFont(language: string): string | null {
  if (language === 'en') return null;
  const envPath = process.env.PDF_FONT_PATH;
  const candidates = [
    envPath,
    'C:/Windows/Fonts/Nirmala.ttf',
    'C:/Windows/Fonts/NirmalaUI.ttf',
    '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf',
    '/usr/share/fonts/truetype/noto/NotoSansTelugu-Regular.ttf',
    '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf',
  ].filter((p): p is string => Boolean(p));
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch {
      /* ignore */
    }
  }
  return null;
}

export async function buildReportPdf(report: AnalysisReport): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.setTitle(`ScamGuard AI report ${report.id}`);
  doc.setAuthor('ScamGuard AI');
  doc.setSubject(`Scam analysis: ${report.kind}`);

  const fontPath = findIndicFont(report.language);
  let font: PDFFont;
  let bold: PDFFont;
  let unicode = false;
  if (fontPath) {
    try {
      const bytes = fs.readFileSync(fontPath);
      font = await doc.embedFont(bytes, { subset: true });
      bold = font;
      unicode = true;
    } catch {
      font = await doc.embedFont(StandardFonts.Helvetica);
      bold = await doc.embedFont(StandardFonts.HelveticaBold);
    }
  } else {
    font = await doc.embedFont(StandardFonts.Helvetica);
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
  }

  if (!unicode) bold = font === bold ? bold : bold;

  let page = doc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;

  const newPage = () => {
    page = doc.addPage([PAGE_W, PAGE_H]);
    y = PAGE_H - MARGIN;
    page.drawText('ScamGuard AI', { x: MARGIN, y: PAGE_H - 26, size: 8, font, color: GREY });
  };

  const ensure = (needed: number) => {
    if (y - needed < MARGIN + 24) newPage();
  };

  const text = (value: string, opts: { size?: number; color?: ReturnType<typeof rgb>; bold?: boolean; indent?: number; gap?: number } = {}) => {
    const size = opts.size ?? 10;
    const f = opts.bold ? bold : font;
    const indent = opts.indent ?? 0;
    const maxWidth = CONTENT_W - indent;
    const lines = wrapText(sanitize(value, unicode), f, size, maxWidth);
    for (const line of lines) {
      ensure(size + 5);
      page.drawText(line, { x: MARGIN + indent, y, size, font: f, color: opts.color ?? NAVY });
      y -= size + 3.4;
    }
    y -= opts.gap ?? 4;
  };

  const rule = () => {
    ensure(14);
    page.drawRectangle({ x: MARGIN, y: y + 4, width: CONTENT_W, height: 0.7, color: rgb(0.85, 0.88, 0.94) });
    y -= 10;
  };

  // Header band
  page.drawRectangle({ x: 0, y: PAGE_H - 108, width: PAGE_W, height: 108, color: NAVY });
  page.drawRectangle({ x: 0, y: PAGE_H - 112, width: PAGE_W, height: 4, color: BLUE });
  page.drawText('SCAMGUARD AI', { x: MARGIN, y: PAGE_H - 52, size: 11, font: bold, color: rgb(0.55, 0.72, 1) });
  page.drawText('Scam analysis report', { x: MARGIN, y: PAGE_H - 78, size: 21, font: bold, color: rgb(1, 1, 1) });
  page.drawText('Detect. Explain. Protect.', { x: MARGIN, y: PAGE_H - 96, size: 9, font, color: rgb(0.65, 0.72, 0.88) });
  y = PAGE_H - 140;

  const scoreColor = riskColor(report.riskLevel);
  ensure(74);
  page.drawRectangle({ x: MARGIN, y: y - 62, width: CONTENT_W, height: 66, color: LIGHT });
  page.drawRectangle({ x: MARGIN, y: y - 62, width: 4, height: 66, color: scoreColor });
  page.drawText(sanitize(report.verdict, unicode), { x: MARGIN + 16, y: y - 18, size: 13, font: bold, color: NAVY });
  page.drawText(
    sanitize(`Risk ${report.riskScore}/100 · ${report.riskLevel.toUpperCase()} · Confidence ${report.confidence}%`, unicode),
    { x: MARGIN + 16, y: y - 36, size: 10, font, color: scoreColor },
  );
  page.drawText(
    sanitize(
      `${report.kind.toUpperCase()} · ${new Date(report.createdAt).toUTCString()} · Language: ${report.language.toUpperCase()}`,
      unicode,
    ),
    { x: MARGIN + 16, y: y - 52, size: 8.5, font, color: GREY },
  );
  y -= 84;

  text('Summary', { size: 13, bold: true, color: VIOLET });
  text(report.summary);
  text(report.confidenceRationale, { size: 8.5, color: GREY });
  rule();

  text('Evidence', { size: 13, bold: true, color: VIOLET });
  if (report.evidence.length === 0) text('No specific indicators were detected by the rule engine.', { color: GREY });
  for (const item of report.evidence) {
    ensure(30);
    const tag = item.source.toUpperCase();
    page.drawText(tag, { x: MARGIN, y, size: 6.5, font: bold, color: item.source === 'external' ? RED : item.source === 'ai' ? VIOLET : BLUE });
    y -= 10;
    text(`${item.label}`, { size: 10, bold: true });
    text(item.explanation, { size: 9, color: rgb(0.2, 0.24, 0.32), indent: 8 });
    if (item.matched.length > 0) {
      text(`Observed text: ${item.matched.slice(0, 3).join(' | ')}`, { size: 8, color: GREY, indent: 8 });
    }
    y -= 3;
  }
  rule();

  text('Scam techniques identified', { size: 13, bold: true, color: VIOLET });
  if (report.techniques.length === 0) text('None identified.', { size: 9, color: GREY });
  for (const t of report.techniques) text(`• ${t.name} — ${t.explanation}`, { size: 9 });
  rule();

  text('Recommended actions', { size: 13, bold: true, color: VIOLET });
  for (const a of report.actions) text(`• ${a}`, { size: 9.5 });
  rule();

  text('Reasoning and scoring transparency', { size: 13, bold: true, color: VIOLET });
  text(report.scoring.formula, { size: 8.5, color: GREY });
  for (const r of report.reasoning) text(`• ${r}`, { size: 8.5 });
  for (const a of report.scoring.adjustments) text(`– ${a}`, { size: 8, color: GREY });
  rule();

  if (report.url) {
    text('URL analysis', { size: 13, bold: true, color: VIOLET });
    text(`Normalised: ${report.url.normalizedUrl ?? report.url.input}`, { size: 8.5 });
    text(`Host: ${report.url.hostname ?? 'n/a'} · Registrable domain: ${report.url.registrableDomain ?? 'n/a'}`, { size: 8.5 });
    text(`DNS: ${report.url.dns.status} · ${report.url.dns.note}`, { size: 8.5, color: GREY });
    for (const check of report.url.checks.filter((c) => c.weight > 0)) {
      text(`• ${check.label} (weight ${check.weight}): ${check.detail}`, { size: 8.5 });
    }
    rule();
  }

  if (report.email) {
    text('Email header findings', { size: 13, bold: true, color: VIOLET });
    text(`From: ${report.email.from.name ?? ''} <${report.email.from.address ?? 'unknown'}>`, { size: 8.5 });
    text(`Reply-To: ${report.email.replyTo.address ?? 'not set'}`, { size: 8.5 });
    text(`Subject: ${report.email.subject}`, { size: 8.5 });
    text(
      `Authentication: SPF ${report.email.authentication.spf ?? 'not present'} · DKIM ${report.email.authentication.dkim ?? 'not present'} · DMARC ${report.email.authentication.dmarc ?? 'not present'}`,
      { size: 8.5, color: GREY },
    );
    for (const m of report.email.mismatches) text(`• ${m}`, { size: 8.5 });
    rule();
  }

  text('Threat intelligence', { size: 13, bold: true, color: VIOLET });
  if (report.intel.length === 0) text('No external lookups were performed for this scan type.', { size: 9, color: GREY });
  for (const finding of report.intel) {
    text(`• ${finding.provider} [${finding.status}]: ${finding.detail}`, { size: 8.5 });
  }
  rule();

  text('AI interpretation status', { size: 13, bold: true, color: VIOLET });
  text(`Status: ${report.ai.status}${report.ai.model ? ` · Model: ${report.ai.model}` : ''}`, { size: 9 });
  if (report.ai.note) text(report.ai.note, { size: 8.5, color: GREY });
  if (report.ai.interpretation) text(report.ai.interpretation, { size: 9 });
  rule();

  text('Limitations', { size: 13, bold: true, color: VIOLET });
  for (const l of report.limitations) text(`• ${l}`, { size: 8.5, color: rgb(0.3, 0.34, 0.42) });

  if (!unicode && report.language !== 'en') {
    y -= 6;
    text('Note: this PDF is rendered without full Unicode font support. Install an Indic font and set PDF_FONT_PATH for native script rendering.', {
      size: 8,
      color: RED,
    });
  }

  // Footer on every page
  const pages = doc.getPages();
  pages.forEach((p: PDFPage, idx: number) => {
    p.drawRectangle({ x: 0, y: 0, width: PAGE_W, height: 22, color: NAVY });
    p.drawText(
      sanitize(
        `ScamGuard AI · Report ${report.id.slice(0, 8)} · Automated assessment, not a guarantee · Page ${idx + 1}/${pages.length}`,
        false,
      ),
      { x: MARGIN, y: 8, size: 7, font, color: rgb(0.7, 0.76, 0.9) },
    );
  });

  return Buffer.from(await doc.save());
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const paragraphs = text.split('\n');
  const out: string[] = [];
  for (const paragraph of paragraphs) {
    if (!paragraph.trim()) {
      out.push('');
      continue;
    }
    const words = paragraph.split(/\s+/);
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      const width = font.widthOfTextAtSize(candidate, size);
      if (width <= maxWidth) {
        line = candidate;
      } else {
        if (line) out.push(line);
        if (font.widthOfTextAtSize(word, size) > maxWidth) {
          // Hard-break extremely long tokens (e.g. URLs).
          let chunk = '';
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, size) > maxWidth) {
              out.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          line = chunk;
        } else {
          line = word;
        }
      }
    }
    if (line) out.push(line);
  }
  return out;
}
