import { config } from '../config.js';
import { randomToken, safeEqual } from './password.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function issueCsrfToken(req, res, forceNew = false) {
  let token = forceNew ? null : req.cookies?.[config.csrfCookieName];
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    token = randomToken(32);
    res.cookie(config.csrfCookieName, token, {
      httpOnly: false, // Double-submit pattern: JS reads it to send the header
      sameSite: 'lax',
      secure: config.isProd,
      maxAge: 24 * 60 * 60 * 1000,
      path: '/',
    });
  }
  return token;
}

export function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  // Same-origin check in addition to double-submit token.
  const origin = req.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.host) {
        return res.status(403).json({ error: 'Cross-origin request rejected' });
      }
    } catch {
      return res.status(403).json({ error: 'Invalid Origin header' });
    }
  }

  const cookieToken = req.cookies?.[config.csrfCookieName];
  const headerToken = req.get('x-csrf-token');
  if (!cookieToken || !headerToken || !safeEqual(cookieToken, headerToken)) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token' });
  }
  return next();
}
