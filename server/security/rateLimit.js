import rateLimit from 'express-rate-limit';
import { config } from '../config.js';

const base = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  // Trust only the immediate proxy (platform preview / reverse proxy).
  validate: { trustProxy: false },
};

export const apiLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 400,
  message: { error: 'Too many requests. Please try again shortly.' },
});

export const authLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 12,
  message: { error: 'Too many authentication attempts. Please wait 15 minutes.' },
  skipSuccessfulRequests: false,
});

export const loginLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { error: 'Too many login attempts. Please wait 15 minutes.' },
  skipSuccessfulRequests: true,
});

export const inquiryLimiter = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 8,
  message: { error: 'Too many inquiries submitted. Please try again later.' },
});

export const writeLimiter = rateLimit({
  ...base,
  windowMs: 60 * 1000,
  limit: 60,
  message: { error: 'Write rate limit exceeded. Please slow down.' },
});

export function clientIp(req) {
  return req.ip || req.socket?.remoteAddress || '';
}

export function describeClient(req) {
  return {
    ip: clientIp(req),
    userAgent: String(req.get('user-agent') || '').slice(0, 300),
  };
}

export { config };
