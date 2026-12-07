import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { env } from './lib/env.js';
import { prisma } from './lib/prisma.js';
import { authRouter } from './routes/auth.js';
import { publicRouter } from './routes/public.js';
import { adminRouter } from './routes/admin.js';
import { seoRouter } from './routes/seo.js';
import { isDiscontinuedPath } from './lib/categories.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (env.corsOrigins.includes(origin) || env.appUrl === origin) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));
  app.use(cookieParser());

  // Prevent indexing of all API routes
  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  app.get('/api/health', async (req, res) => {
    const checkDb = req.query.db === 'true' || req.query.deep === 'true';
    if (!checkDb) {
      res.json({
        status: 'ok',
        service: 'telly-shine-entertainment',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({
        status: 'ok',
        database: 'connected',
        service: 'telly-shine-entertainment',
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      console.error('[Health DB Check]', err);
      res.status(503).json({
        status: 'degraded',
        database: 'unreachable',
        service: 'telly-shine-entertainment',
        timestamp: new Date().toISOString(),
      });
    }
  });

  app.use('/api/auth', authRouter);
  app.use('/api/public', publicRouter);
  app.use('/api/admin', adminRouter);
  app.use('/', seoRouter);

  // Return 410 Gone for permanently discontinued category & article paths
  app.use((req, res, next) => {
    if ((req.method === 'GET' || req.method === 'HEAD') && isDiscontinuedPath(req.path)) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      const indexFile = path.join(path.resolve(process.cwd(), 'dist'), 'index.html');
      if (fs.existsSync(indexFile) && !process.env.VERCEL && req.accepts('html')) {
        res.status(410).sendFile(indexFile);
        return;
      }
      res.status(410).json({ error: 'This category has been permanently discontinued.' });
      return;
    }
    next();
  });

  // In production standalone server mode, serve built Vite client assets
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir) && !process.env.VERCEL) {
    app.use(express.static(distDir, { index: false }));

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      if (req.path.startsWith('/admin')) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  // Centralized error handler (prevents leaking stack traces to clients)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ error: 'Uploaded file exceeds the 10 MB size limit.' });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }

    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Malformed JSON request body' });
      return;
    }

    console.error('[Unhandled Express Error]', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
