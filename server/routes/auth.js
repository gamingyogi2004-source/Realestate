import { Router } from 'express';
import { db, nowIso, toIso } from '../db.js';
import { config } from '../config.js';
import { hashPassword, verifyPassword, randomToken, sha256 } from '../security/password.js';
import { issueCsrfToken } from '../security/csrf.js';
import { audit } from '../security/audit.js';
import { authLimiter, loginLimiter } from '../security/rateLimit.js';
import { createSession, destroySession, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  registerSchema, loginSchema, forgotSchema, resetSchema,
  changePasswordSchema, profileSchema,
} from '../validation/schemas.js';
import { sendPasswordResetEmail } from '../utils/mailer.js';

const router = Router();

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    roleId: user.roleId,
    permissions: user.permissions,
    createdAt: user.createdAt,
  };
}

router.get('/csrf', (req, res) => {
  const csrfToken = issueCsrfToken(req, res);
  res.json({ csrfToken });
});

router.get('/me', (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null });
});

router.post('/register', authLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      audit(req, 'auth.register', { actorEmail: email, status: 'failure', details: { reason: 'email_exists' } });
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    const customerRole = db.prepare("SELECT id FROM roles WHERE name = 'customer'").get();
    const hash = await hashPassword(password);
    const info = db.prepare(`
      INSERT INTO users (name, email, password_hash, role_id, phone)
      VALUES (?, ?, ?, ?, ?)
    `).run(name, email, hash, customerRole.id, phone);

    const user = db.prepare(`
      SELECT u.id, u.name, u.email, u.phone, u.created_at, r.name AS role
      FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?
    `).get(info.lastInsertRowid);

    req.sessionId = createSession(res, req, user.id, false);
    const csrfToken = issueCsrfToken(req, res, true);
    audit(req, 'auth.register', { actorId: user.id, actorEmail: user.email, entityType: 'user', entityId: user.id });

    const permissions = db.prepare(`
      SELECT p.code FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id
      WHERE rp.role_id = ?
    `).all(customerRole.id).map((r) => r.code);

    return res.status(201).json({
      csrfToken,
      user: publicUser({
        id: user.id, name: user.name, email: user.email, phone: user.phone,
        role: user.role, roleId: customerRole.id, permissions, createdAt: toIso(user.created_at),
      }),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', loginLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body;
    const row = db.prepare(`
      SELECT u.*, r.name AS role_name
      FROM users u JOIN roles r ON r.id = u.role_id
      WHERE u.email = ?
    `).get(email);

    const genericFailure = () => {
      audit(req, 'auth.login', { actorEmail: email, status: 'failure', details: { reason: 'invalid_credentials' } });
      return res.status(401).json({ error: 'Invalid email or password' });
    };

    if (!row || !row.is_active) return genericFailure();

    if (row.locked_until && new Date(toIso(row.locked_until)).getTime() > Date.now()) {
      audit(req, 'auth.login', { actorId: row.id, actorEmail: email, status: 'failure', details: { reason: 'locked' } });
      return res.status(429).json({ error: 'Account temporarily locked due to failed attempts. Try again in 15 minutes.' });
    }

    const valid = await verifyPassword(password, row.password_hash);
    if (!valid) {
      const attempts = row.failed_login_attempts + 1;
      const lockUntil = attempts >= config.maxLoginAttempts
        ? new Date(Date.now() + config.lockoutMs).toISOString()
        : null;
      db.prepare('UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?')
        .run(attempts, lockUntil, row.id);
      return genericFailure();
    }

    db.prepare('UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?').run(row.id);
    // Rotate CSRF token on authentication to prevent session fixation.
    req.sessionId = createSession(res, req, row.id, rememberMe);
    const csrfToken = issueCsrfToken(req, res, true);

    const permissions = db.prepare(`
      SELECT p.code FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id
      WHERE rp.role_id = ?
    `).all(row.role_id).map((r) => r.code);

    audit(req, 'auth.login', { actorId: row.id, actorEmail: row.email, entityType: 'user', entityId: row.id });
    return res.json({
      csrfToken,
      user: publicUser({
        id: row.id, name: row.name, email: row.email, phone: row.phone,
        role: row.role_name, roleId: row.role_id, permissions, createdAt: toIso(row.created_at),
      }),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', requireAuth, (req, res) => {
  audit(req, 'auth.logout', { entityType: 'user', entityId: req.user.id });
  destroySession(req, res);
  req.sessionId = null;
  req.user = null;
  const csrfToken = issueCsrfToken(req, res, true);
  res.json({ ok: true, csrfToken });
});

router.post('/forgot-password', authLimiter, validate(forgotSchema), async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = db.prepare('SELECT id, email, is_active FROM users WHERE email = ?').get(email);
    const generic = {
      message: 'If an account exists for that email, a password reset link has been sent.',
    };

    if (user && user.is_active) {
      const token = randomToken(32);
      const expiresAt = new Date(Date.now() + config.resetTokenTtlMs).toISOString();
      db.prepare('INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)')
        .run(user.id, sha256(token), expiresAt);

      const baseUrl = config.appUrl || `${req.protocol}://${req.get('host')}`;
      const resetUrl = `${baseUrl}/reset-password?token=${token}`;
      let delivered = false;
      try {
        delivered = await sendPasswordResetEmail(user.email, resetUrl);
      } catch (mailErr) {
        console.error('[mail] password reset delivery failed:', mailErr.message);
      }
      audit(req, 'auth.password_reset_requested', { actorId: user.id, actorEmail: user.email, entityType: 'user', entityId: user.id });

      // In development without SMTP, expose the link so the flow is testable.
      if (!config.isProd && !delivered) generic.devResetUrl = resetUrl;
    }
    return res.json(generic);
  } catch (err) {
    return next(err);
  }
});

router.post('/reset-password', authLimiter, validate(resetSchema), async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const hash = sha256(token);
    const row = db.prepare(`
      SELECT prt.*, u.id AS uid, u.email
      FROM password_reset_tokens prt JOIN users u ON u.id = prt.user_id
      WHERE prt.token_hash = ?
    `).get(hash);

    if (!row || row.used_at || new Date(toIso(row.expires_at)).getTime() <= Date.now()) {
      audit(req, 'auth.password_reset', { status: 'failure', details: { reason: 'invalid_token' } });
      return res.status(400).json({ error: 'Reset link is invalid or has expired' });
    }

    const newHash = await hashPassword(password);
    db.transaction(() => {
      db.prepare('UPDATE users SET password_hash = ?, failed_login_attempts = 0, locked_until = NULL, updated_at = ? WHERE id = ?')
        .run(newHash, nowIso(), row.uid);
      db.prepare('UPDATE password_reset_tokens SET used_at = ? WHERE id = ?').run(nowIso(), row.id);
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.uid);
    })();

    if (req.sessionId) destroySession(req, res);
    audit(req, 'auth.password_reset', { actorId: row.uid, actorEmail: row.email, entityType: 'user', entityId: row.uid });
    return res.json({ message: 'Password has been reset. You can now sign in.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/change-password', requireAuth, validate(changePasswordSchema), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
    if (!(await verifyPassword(currentPassword, row.password_hash))) {
      audit(req, 'auth.change_password', { status: 'failure', details: { reason: 'wrong_current' } });
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    const newHash = await hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
      .run(newHash, nowIso(), req.user.id);
    // Invalidate all other sessions
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND id != ?').run(req.user.id, req.sessionId);
    audit(req, 'auth.change_password', { entityType: 'user', entityId: req.user.id });
    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    return next(err);
  }
});

router.patch('/profile', requireAuth, validate(profileSchema), (req, res) => {
  const { name, phone } = req.body;
  db.prepare('UPDATE users SET name = ?, phone = ?, updated_at = ? WHERE id = ?')
    .run(name, phone, nowIso(), req.user.id);
  audit(req, 'user.update_profile', { entityType: 'user', entityId: req.user.id });
  return res.json({
    user: { ...req.user, name, phone },
  });
});

export default router;
