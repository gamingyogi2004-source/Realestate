import { Router } from 'express';
import { db, nowIso, toIso } from '../db.js';
import { validate } from '../middleware/validate.js';
import { requirePermission } from '../middleware/auth.js';
import {
  adminUserCreateSchema, adminUserPatchSchema, rolePermissionsSchema,
} from '../validation/schemas.js';
import { hashPassword } from '../security/password.js';
import { audit } from '../security/audit.js';

const router = Router();

function fullPermissions() {
  return db.prepare(`
    SELECT rp.role_id, p.code FROM role_permissions rp
    JOIN permissions p ON p.id = rp.permission_id
  `).all();
}

router.get('/overview', requirePermission('analytics:read'), (req, res) => {
  const scoped = !req.user.permissions.includes('properties:manage_any');
  const stats = {
    totalProperties: scoped
      ? db.prepare('SELECT COUNT(*) c FROM properties WHERE owner_id = ?').get(req.user.id).c
      : db.prepare('SELECT COUNT(*) c FROM properties').get().c,
    published: scoped
      ? db.prepare("SELECT COUNT(*) c FROM properties WHERE owner_id = ? AND status = 'published'").get(req.user.id).c
      : db.prepare("SELECT COUNT(*) c FROM properties WHERE status = 'published'").get().c,
    totalUsers: req.user.permissions.includes('users:read')
      ? db.prepare('SELECT COUNT(*) c FROM users').get().c : null,
    totalInquiries: scoped
      ? db.prepare('SELECT COUNT(*) c FROM inquiries i JOIN properties p ON p.id = i.property_id WHERE p.owner_id = ?').get(req.user.id).c
      : db.prepare('SELECT COUNT(*) c FROM inquiries').get().c,
    newInquiries: scoped
      ? db.prepare("SELECT COUNT(*) c FROM inquiries i JOIN properties p ON p.id = i.property_id WHERE p.owner_id = ? AND i.status = 'new'").get(req.user.id).c
      : db.prepare("SELECT COUNT(*) c FROM inquiries WHERE status = 'new'").get().c,
    totalViews: scoped
      ? db.prepare('SELECT COALESCE(SUM(views),0) c FROM properties WHERE owner_id = ?').get(req.user.id).c
      : db.prepare('SELECT COALESCE(SUM(views),0) c FROM properties').get().c,
  };

  const recentActivity = (req.user.permissions.includes('audit:read')
    ? db.prepare(`SELECT a.*, u.name AS actor_name FROM audit_logs a
        LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.id DESC LIMIT 12`).all()
    : db.prepare(`SELECT a.*, u.name AS actor_name FROM audit_logs a
        LEFT JOIN users u ON u.id = a.actor_id WHERE a.actor_id = ? ORDER BY a.id DESC LIMIT 12`).all(req.user.id)
  ).map((r) => ({ ...r, details: safeParse(r.details_json) }));

  const statusBreakdown = db.prepare('SELECT status, COUNT(*) count FROM properties GROUP BY status').all();
  const inquiryBreakdown = db.prepare('SELECT status, COUNT(*) count FROM inquiries GROUP BY status').all();

  return res.json({ stats, recentActivity, statusBreakdown, inquiryBreakdown });
});

function safeParse(str) {
  try { return JSON.parse(str || '{}'); } catch { return {}; }
}

// ---- Users ----
router.get('/users', requirePermission('users:read'), (_req, res) => {
  const rows = db.prepare(`
    SELECT u.id, u.name, u.email, u.phone, u.is_active, u.role_id, u.failed_login_attempts,
           u.locked_until, u.created_at, u.updated_at, r.name AS role_name,
           (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.expires_at > ?) AS active_sessions,
           (SELECT COUNT(*) FROM properties p WHERE p.owner_id = u.id) AS property_count
    FROM users u JOIN roles r ON r.id = u.role_id
    ORDER BY u.id DESC
  `).all(nowIso());
  return res.json({ items: rows, roles: db.prepare('SELECT id, name, description FROM roles ORDER BY id').all() });
});

router.post('/users', requirePermission('users:manage'), validate(adminUserCreateSchema), async (req, res, next) => {
  try {
    const { name, email, password, phone, roleId, isActive } = req.body;
    const role = db.prepare('SELECT id, name FROM roles WHERE id = ?').get(roleId);
    if (!role) return res.status(400).json({ error: 'Invalid role' });
    if (role.name === 'admin' && !req.user.permissions.includes('roles:manage')) {
      return res.status(403).json({ error: 'Only administrators can create admin accounts' });
    }
    const hash = await hashPassword(password);
    const info = db.prepare(`
      INSERT INTO users (name, email, password_hash, role_id, phone, is_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name, email, hash, roleId, phone, isActive ? 1 : 0);
    audit(req, 'admin.user_create', {
      entityType: 'user', entityId: info.lastInsertRowid,
      details: { email, role: role.name },
    });
    return res.status(201).json({ id: info.lastInsertRowid, message: 'User created' });
  } catch (err) {
    return next(err);
  }
});

router.patch('/users/:id', requirePermission('users:manage'), validate(adminUserPatchSchema), (req, res) => {
  const id = Number(req.params.id);
  const target = db.prepare('SELECT u.*, r.name AS role_name FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'User not found' });

  if (id === req.user.id && req.body.isActive === false) {
    return res.status(400).json({ error: 'You cannot deactivate your own account' });
  }
  if (target.role_name === 'admin' && (req.body.isActive === false || (req.body.roleId && req.body.roleId !== target.role_id))) {
    const otherAdmins = db.prepare(`
      SELECT COUNT(*) c FROM users u JOIN roles r ON r.id = u.role_id
      WHERE r.name = 'admin' AND u.is_active = 1 AND u.id != ?
    `).get(id).c;
    if (!otherAdmins) return res.status(400).json({ error: 'At least one active administrator must remain' });
  }
  if (req.body.roleId) {
    const role = db.prepare('SELECT name FROM roles WHERE id = ?').get(req.body.roleId);
    if (!role) return res.status(400).json({ error: 'Invalid role' });
    if (role.name === 'admin' && !req.user.permissions.includes('roles:manage')) {
      return res.status(403).json({ error: 'Only administrators can grant the admin role' });
    }
  }

  const name = req.body.name ?? target.name;
  const phone = req.body.phone ?? target.phone;
  const roleId = req.body.roleId ?? target.role_id;
  const isActive = req.body.isActive === undefined ? target.is_active : (req.body.isActive ? 1 : 0);

  db.prepare('UPDATE users SET name = ?, phone = ?, role_id = ?, is_active = ?, updated_at = ? WHERE id = ?')
    .run(name, phone, roleId, isActive, nowIso(), id);
  if (!isActive) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);

  audit(req, 'admin.user_update', {
    entityType: 'user', entityId: id,
    details: { roleId, isActive: Boolean(isActive) },
  });
  return res.json({ ok: true });
});

router.delete('/users/:id', requirePermission('users:manage'), (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: 'You cannot delete your own account' });
  const target = db.prepare('SELECT id, email FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'User not found' });
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  audit(req, 'admin.user_delete', { entityType: 'user', entityId: id, details: { email: target.email } });
  return res.json({ ok: true });
});

// ---- Roles & Permissions ----
router.get('/roles', requirePermission('roles:read'), (_req, res) => {
  const roles = db.prepare(`
    SELECT r.*, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) AS user_count
    FROM roles r ORDER BY r.id
  `).all();
  const permissions = db.prepare('SELECT * FROM permissions ORDER BY category, code').all();
  const map = fullPermissions();
  return res.json({
    roles: roles.map((r) => ({
      ...r,
      is_system: Boolean(r.is_system),
      permissionIds: map.filter((m) => m.role_id === r.id)
        .map((m) => permissions.find((p) => p.code === m.code)?.id).filter(Boolean),
    })),
    permissions,
  });
});

router.post('/roles', requirePermission('roles:manage'), (req, res) => {
  const name = String(req.body?.name || '').trim().toLowerCase();
  const description = String(req.body?.description || '').trim().slice(0, 200);
  if (!/^[a-z][a-z0-9_-]{1,39}$/.test(name)) {
    return res.status(400).json({ error: 'Role name must be 2-40 lowercase letters, numbers, - or _' });
  }
  const info = db.prepare('INSERT INTO roles (name, description, is_system) VALUES (?, ?, 0)')
    .run(name, description);
  audit(req, 'admin.role_create', { entityType: 'role', entityId: info.lastInsertRowid, details: { name } });
  return res.status(201).json({ id: info.lastInsertRowid, name });
});

router.put('/roles/:id/permissions', requirePermission('roles:manage'), validate(rolePermissionsSchema), (req, res) => {
  const id = Number(req.params.id);
  const role = db.prepare('SELECT * FROM roles WHERE id = ?').get(id);
  if (!role) return res.status(404).json({ error: 'Role not found' });
  if (role.is_system) {
    return res.status(403).json({ error: 'System role permissions cannot be edited here; use the role editor for custom roles' });
  }
  const ids = [...new Set(req.body.permissionIds)];
  const valid = db.prepare(`SELECT COUNT(*) c FROM permissions WHERE id IN (${ids.map(() => '?').join(',') || 'NULL'})`).get(...ids).c;
  if (valid !== ids.length) return res.status(400).json({ error: 'Invalid permission ID' });

  db.transaction(() => {
    db.prepare('DELETE FROM role_permissions WHERE role_id = ?').run(id);
    const insert = db.prepare('INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)');
    for (const pid of ids) insert.run(id, pid);
  })();
  audit(req, 'admin.role_permissions', { entityType: 'role', entityId: id, details: { count: ids.length } });
  return res.json({ ok: true });
});

// ---- Audit log ----
router.get('/audit', requirePermission('audit:read'), (req, res) => {
  const action = String(req.query.action || '').trim();
  const status = ['success', 'failure'].includes(req.query.status) ? req.query.status : null;
  const rows = db.prepare(`
    SELECT a.*, u.name AS actor_name FROM audit_logs a
    LEFT JOIN users u ON u.id = a.actor_id
    WHERE (? = '' OR a.action LIKE ?) AND (? IS NULL OR a.status = ?)
    ORDER BY a.id DESC LIMIT 200
  `).all(action, `%${action}%`, status, status);
  return res.json({ items: rows.map((r) => ({ ...r, details: safeParse(r.details_json) })) });
});

router.get('/activity', requirePermission('analytics:read'), (req, res) => {
  const days = Math.min(30, Math.max(7, Number(req.query.days) || 14));
  const rows = db.prepare(`
    SELECT date(created_at) AS day, COUNT(*) AS count
    FROM audit_logs
    WHERE created_at >= datetime('now', ?)
    GROUP BY date(created_at) ORDER BY day ASC
  `).all(`-${days} days`);
  const inquiries = db.prepare(`
    SELECT date(created_at) AS day, COUNT(*) AS count
    FROM inquiries WHERE created_at >= datetime('now', ?)
    GROUP BY date(created_at) ORDER BY day ASC
  `).all(`-${days} days`);

  // Fill missing days so charts render a continuous timeline.
  const eventMap = new Map(rows.map((r) => [r.day, r.count]));
  const inquiryMap = new Map(inquiries.map((r) => [r.day, r.count]));
  const series = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    series.push({ day: d, count: eventMap.get(d) || 0, inquiries: inquiryMap.get(d) || 0 });
  }
  return res.json({ events: series, inquiries });
});

export default router;
