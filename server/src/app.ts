import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Express } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { config, publicConfig } from './config.js';
import { attachUser } from './services/auth.js';
import { errorHandler, notFound, originCheck, rateLimit, securityHeaders } from './middleware/security.js';
import authRoutes from './routes/auth.js';
import scanRoutes from './routes/scans.js';
import historyRoutes from './routes/history.js';
import assistantRoutes from './routes/assistant.js';
import educationRoutes from './routes/education.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../../client/dist');

export function createApp(): Express {
  const app = express();

  if (config.trustProxy) app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(securityHeaders);
  app.use(
    cors({
      origin(origin, cb) {
        // Allow same-origin/no-origin requests (curl, server-to-server) and configured origins.
        if (!origin || config.clientOrigins.includes(origin)) return cb(null, true);
        return cb(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '150kb' }));
  app.use(rateLimit({ max: config.rateLimits.globalPer15Min, windowMs: 15 * 60_000, scope: 'global' }));
  app.use(attachUser);
  app.use(originCheck);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'scamguard-ai', time: new Date().toISOString() });
  });

  app.get('/api/meta/config', (_req, res) => {
    res.json({ config: publicConfig() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/scans', scanRoutes);
  app.use('/api/history', historyRoutes);
  app.use('/api/assistant', assistantRoutes);
  app.use('/api/education', educationRoutes);

  // In production, optionally serve the built client from the same origin.
  if (config.isProd && fs.existsSync(clientDist)) {
    app.use(
      express.static(clientDist, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
          else if (/\.(js|css|woff2?|png|jpg|jpeg|svg|webp)$/.test(filePath)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        },
      }),
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
