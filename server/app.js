import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { initSchema } from './db.js';
import { apiLimiter } from './security/rateLimit.js';
import { csrfProtection } from './security/csrf.js';
import { attachUser } from './middleware/auth.js';
import { notFoundHandler, errorHandler } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import propertyRoutes from './routes/properties.js';
import inquiryRoutes from './routes/inquiries.js';
import favoriteRoutes from './routes/favorites.js';
import adminPropertyRoutes from './routes/adminProperties.js';
import adminRoutes from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

export function createApp() {
  initSchema();
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet({
    contentSecurityPolicy: false, // Vite-generated inline styles / dev HMR need flexibility; tighten with nonces in production CSP
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));
  app.use(compression());
  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());
  app.use(apiLimiter);
  app.use(attachUser);
  app.use('/api', csrfProtection);

  app.get('/api/health', (_req, res) => res.json({ status: 'ok', environment: config.env }));
  app.use('/api/auth', authRoutes);
  app.use('/api/properties', propertyRoutes);
  app.use('/api/inquiries', inquiryRoutes);
  app.use('/api/favorites', favoriteRoutes);
  app.use('/api/admin/properties', adminPropertyRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', notFoundHandler);

  const distDir = path.join(ROOT, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir, { maxAge: '7d', index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
