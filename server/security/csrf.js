import { db, nowIso, toIso } from '../db.js';
import { config } from '../config.js';
import { randomToken, safeEqual, sha256 } from './password.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const CSRF_TTL_MS = 24 * 60 * 60 * 1000;

const cookieOptions = () => ({
  httpOnly: false, // Double-submit pattern; token is also returned in JSON
  sameSite: config.cookieSameSite,
  secure: config.isProd || config.cookieSameSite === 'none',
  maxAge: CSRF_TTL_MS,
  path: '/',
});

/**
 * Issue a fresh CSRF token, bind it to the current session (if any), and store
 * its hash server-side. Works even when a browser blocks third-party cookies.
 */
export function issueCsrfToken(req, res, _forceNew = false) {
  const token = randomToken(32);
  const hash = sha256(token);
  const expiresAt = new Date(Date.now() + CSRF_TTL_MS).toISOString();

  db.prepare('DELETE FROM csrf_tokens WHERE expires_at < ?').run(nowIso());
  db.prepare('INSERT OR REPLACE INTO csrf_tokens (token_hash, expires_at) VALUES (?, ?)')
    .run(hash, expiresAt);
  if (req.sessionId) {
    db.prepare('UPDATE sessions SET csrf_hash = ? WHERE id = ?').run(hash, req.sessionId);
  }

  res.cookie(config.csrfCookieName, token, cookieOptions());
  return token;
}

export function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  // Same-origin check (allow the forwarded host when behind a preview proxy).
  const origin = req.headers.origin;
  if (origin) {
    const allowedHosts = new Set([req.headers.host, req.headers['x-forwarded-host']].filter(Boolean));
    if (config.appUrl) {
      try { allowedHosts.add(new URL(config.appUrl).host); } catch { /* ignore */ }
    }
    try {
      if (!allowedHosts.has(new URL(origin).host)) {
        return res.status(403).json({ error: 'Cross-origin request rejected' });
      }
    } catch {
      return res.status(403).json({ error: 'Invalid Origin header' });
    }
  }

  const headerToken = req.get('x-csrf-token');
  if (!headerToken || !/^[a-f0-9]{64}$/.test(headerToken)) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token' });
  }
  const hash = sha256(headerToken);

  // Authenticated requests: the token must be bound to this exact session.
  if (req.user && req.sessionId) {
    const row = db.prepare('SELECT csrf_hash FROM sessions WHERE id = ?').get(req.sessionId);
    if (row && safeEqual(hash, row.csrf_hash)) return next();
    return res.status(403).json({ error: 'Invalid or missing CSRF token' });
  }

  // Anonymous requests: verify against issued tokens; cookie must match when present.
  const cookieToken = req.cookies?.[config.csrfCookieName];
  if (cookieToken && !safeEqual(cookieToken, headerToken)) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token' });
  }
  const row = db.prepare('SELECT expires_at FROM csrf_tokens WHERE token_hash = ?').get(hash);
  if (row && new Date(toIso(row.expires_at)).getTime() > Date.now()) return next();
  return res.status(403).json({ error: 'Invalid or missing CSRF token' });
}
