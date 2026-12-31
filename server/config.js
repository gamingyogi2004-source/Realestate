import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

export const config = {
  env: process.env.NODE_ENV || 'development',
  isProd,
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '0.0.0.0',
  dbPath: process.env.DATABASE_PATH || './data/aurelia.db',
  sessionCookieName: 'aurelia_sid',
  csrfCookieName: 'aurelia_csrf',
  cookieSameSite: ['strict', 'lax', 'none'].includes(process.env.COOKIE_SAMESITE)
    ? process.env.COOKIE_SAMESITE
    : 'lax',
  sessionTtlMs: 7 * 24 * 60 * 60 * 1000,
  rememberMeTtlMs: 30 * 24 * 60 * 60 * 1000,
  resetTokenTtlMs: 30 * 60 * 1000,
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 12,
  maxLoginAttempts: 5,
  lockoutMs: 15 * 60 * 1000,
  appUrl: process.env.APP_URL || '',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Aurelia Estates <no-reply@aurelia.estates>',
  },
};
