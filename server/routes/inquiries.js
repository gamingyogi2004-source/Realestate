import { Router } from 'express';
import { db, nowIso } from '../db.js';
import { validate } from '../middleware/validate.js';
import { inquirySchema } from '../validation/schemas.js';
import { inquiryLimiter } from '../security/rateLimit.js';
import { audit } from '../security/audit.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';

const router = Router();

// Authenticated customers or anyone can enquire about a published property.
router.post('/', inquiryLimiter, validate(inquirySchema), (req, res) => {
  const { propertyId, name, email, phone, message } = req.body;
  const property = db.prepare("SELECT id, title, status FROM properties WHERE id = ? AND status = 'published'").get(propertyId);
  if (!property) return res.status(404).json({ error: 'Property not found' });

  const info = db.prepare(`
    INSERT INTO inquiries (property_id, user_id, name, email, phone, message)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(propertyId, req.user?.id ?? null, name, email, phone, message);

  audit(req, 'inquiry.create', {
    entityType: 'inquiry', entityId: info.lastInsertRowid,
    details: { propertyId, propertyTitle: property.title },
  });
  return res.status(201).json({ id: info.lastInsertRowid, message: 'Inquiry received. An advisor will be in touch shortly.' });
});

// Users may only read their own inquiries; staff with permission may read all.
router.get('/mine', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT i.*, p.title AS property_title, p.slug AS property_slug, p.images_json
    FROM inquiries i JOIN properties p ON p.id = i.property_id
    WHERE i.user_id = ?
    ORDER BY i.created_at DESC
  `).all(req.user.id);
  return res.json({ items: rows.map((r) => {
    let image = '/images/hero-architecture.jpg';
    try { image = JSON.parse(r.images_json || '[]')[0] || image; } catch { /* ignore */ }
    const { images_json, ...rest } = r;
    return { ...rest, propertyImage: image };
  }) });
});

router.get('/', requirePermission('inquiries:read'), (req, res) => {
  const status = ['new', 'contacted', 'closed'].includes(req.query.status) ? req.query.status : null;
  const rows = db.prepare(`
    SELECT i.*, p.title AS property_title, p.slug AS property_slug, u.name AS submitted_by
    FROM inquiries i
    JOIN properties p ON p.id = i.property_id
    LEFT JOIN users u ON u.id = i.user_id
    WHERE (? IS NULL OR i.status = ?)
    ORDER BY i.created_at DESC LIMIT 200
  `).all(status, status);
  return res.json({ items: rows });
});

router.patch('/:id/status', requirePermission('inquiries:manage'), (req, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status;
  if (!['new', 'contacted', 'closed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const info = db.prepare('UPDATE inquiries SET status = ?, updated_at = ? WHERE id = ?').run(status, nowIso(), id);
  if (!info.changes) return res.status(404).json({ error: 'Inquiry not found' });
  audit(req, 'inquiry.status_change', { entityType: 'inquiry', entityId: id, details: { status } });
  return res.json({ ok: true, status });
});

export default router;
