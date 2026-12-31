import crypto from 'node:crypto';
import { db, nowIso, toIso } from '../db.js';
import { config } from '../config.js';
import { sha256 } from '../security/password.js';

function loadSession(req) {
  const token = req.cookies?.[config.sessionCookieName];
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;

  const sessionId = sha256(token);
  const row = db.prepare(`
    SELECT s.id, s.expires_at, s.last_seen_at, u.id AS user_id, u.name, u.email,
           u.is_active, u.phone, u.role_id, u.created_at, r.name AS role_name
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    JOIN roles r ON r.id = u.role_id
    WHERE s.id = ?
  `).get(sessionId);

  if (!row) return null;
  if (new Date(toIso(row.expires_at)).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
    return null;
  }
  if (!row.is_active) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
    return null;
  }

  // Sliding session refresh if last seen more than an hour ago
  if (Date.now() - new Date(toIso(row.last_seen_at)).getTime() > 60 * 60 * 1000) {
    db.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?').run(nowIso(), sessionId);
  }

  const permissions = db.prepare(`
    SELECT p.code
    FROM role_permissions rp
    JOIN permissions p ON p.id = rp.permission_id
    WHERE rp.role_id = ?
    ORDER BY p.code
  `).all(row.role_id).map((p) => p.code);

  return {
    sessionId,
    user: {
      id: row.user_id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      roleId: row.role_id,
      role: row.role_name,
      permissions,
      createdAt: toIso(row.created_at),
    },
  };
}

export function attachUser(req, _res, next) {
  const result = loadSession(req);
  if (result) {
    req.sessionId = result.sessionId;
    req.user = result.user;
  } else {
    req.user = null;
    req.sessionId = null;
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  return next();
}

export function requirePermission(...codes) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    const perms = new Set(req.user.permissions);
    const allowed = codes.length === 0 || codes.some((code) => perms.has(code));
    if (!allowed) {
      return res.status(403).json({ error: 'You do not have permission to perform this action' });
    }
    return next();
  };
}

export function createSession(res, req, userId, rememberMe = false) {
  const token = crypto.randomBytes(32).toString('hex');
  const ttl = rememberMe ? config.rememberMeTtlMs : config.sessionTtlMs;
  const expiresAt = new Date(Date.now() + ttl).toISOString();
  const { ip, userAgent } = {
    ip: req.ip || req.socket?.remoteAddress || '',
    userAgent: String(req.get('user-agent') || '').slice(0, 300),
  };

  const sessionId = sha256(token);
  db.prepare(`
    INSERT INTO sessions (id, user_id, expires_at, ip_address, user_agent)
    VALUES (?, ?, ?, ?, ?)
  `).run(sessionId, userId, expiresAt, ip, userAgent);

  res.cookie(config.sessionCookieName, token, {
    httpOnly: true,
    sameSite: config.cookieSameSite,
    secure: config.isProd || config.cookieSameSite === 'none',
    maxAge: ttl,
    path: '/',
  });
  return sessionId;
}

export function destroySession(req, res) {
  if (req.sessionId) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(req.sessionId);
  }
  res.clearCookie(config.sessionCookieName, {
    httpOnly: true,
    sameSite: config.cookieSameSite,
    secure: config.isProd || config.cookieSameSite === 'none',
    path: '/',
  });
}
