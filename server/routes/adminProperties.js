import { Router } from 'express';
import { db, nowIso } from '../db.js';
import { validate } from '../middleware/validate.js';
import { requirePermission } from '../middleware/auth.js';
import { propertySchema, propertyPatchSchema } from '../validation/schemas.js';
import { parseProperty, serializePropertyInput, uniqueSlug } from '../utils/properties.js';
import { audit } from '../security/audit.js';
import { writeLimiter } from '../security/rateLimit.js';

const router = Router();
router.use(writeLimiter);

function canManage(req, row) {
  if (req.user.permissions.includes('properties:manage_any')) return true;
  return row.owner_id === req.user.id;
}

router.get('/', requirePermission('properties:read'), (req, res) => {
  const status = ['draft', 'published', 'unpublished'].includes(req.query.status) ? req.query.status : null;
  const scoped = !req.user.permissions.includes('properties:manage_any');
  const rows = db.prepare(`
    SELECT p.*, u.name AS agent_name FROM properties p
    LEFT JOIN users u ON u.id = p.owner_id
    WHERE (? IS NULL OR p.status = ?) AND (? = 0 OR p.owner_id = ?)
    ORDER BY p.updated_at DESC, p.id DESC LIMIT 300
  `).all(status, status, scoped ? 1 : 0, req.user.id);
  return res.json({ items: rows.map(parseProperty) });
});

router.get('/:id', requirePermission('properties:read'), (req, res) => {
  const row = db.prepare(`
    SELECT p.*, u.name AS agent_name FROM properties p
    LEFT JOIN users u ON u.id = p.owner_id WHERE p.id = ?
  `).get(Number(req.params.id));
  if (!row || !canManage(req, row)) return res.status(404).json({ error: 'Property not found' });
  return res.json({ property: parseProperty(row) });
});

router.post('/', requirePermission('properties:create'), validate(propertySchema), (req, res) => {
  const data = serializePropertyInput(req.body);
  // Agents cannot self-publish without the publish permission; they can submit drafts.
  if (!req.user.permissions.includes('properties:publish') && data.status === 'published') {
    data.status = 'draft';
  }
  const slug = uniqueSlug(data.title);
  const info = db.prepare(`
    INSERT INTO properties (
      slug, title, subtitle, description, price, listing_type, property_type, status,
      bedrooms, bathrooms, area_sqm, year_built, city, neighborhood, address, country,
      images_json, amenities_json, featured, owner_id
    ) VALUES (
      @slug, @title, @subtitle, @description, @price, @listing_type, @property_type, @status,
      @bedrooms, @bathrooms, @area_sqm, @year_built, @city, @neighborhood, @address, @country,
      @images_json, @amenities_json, @featured, @owner_id
    )
  `).run({ ...data, slug, owner_id: req.user.id });

  audit(req, 'property.create', {
    entityType: 'property', entityId: info.lastInsertRowid,
    details: { title: data.title, status: data.status },
  });
  const row = db.prepare('SELECT * FROM properties WHERE id = ?').get(info.lastInsertRowid);
  return res.status(201).json({ property: parseProperty(row) });
});

router.patch('/:id', requirePermission('properties:update'), validate(propertyPatchSchema), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM properties WHERE id = ?').get(id);
  if (!existing || !canManage(req, existing)) return res.status(404).json({ error: 'Property not found' });

  const parsed = serializePropertyInput({ ...parseProperty(existing), ...req.body });
  if (req.body.status === 'published' && !req.user.permissions.includes('properties:publish')) {
    return res.status(403).json({ error: 'You do not have permission to publish listings' });
  }
  if (req.body.featured === true && !req.user.permissions.includes('properties:manage_any')) {
    return res.status(403).json({ error: 'Only administrators can feature listings' });
  }

  const titleChanged = parsed.title !== existing.title;
  db.prepare(`
    UPDATE properties SET
      slug = @slug, title = @title, subtitle = @subtitle, description = @description,
      price = @price, listing_type = @listing_type, property_type = @property_type,
      status = @status, bedrooms = @bedrooms, bathrooms = @bathrooms, area_sqm = @area_sqm,
      year_built = @year_built, city = @city, neighborhood = @neighborhood, address = @address,
      country = @country, images_json = @images_json, amenities_json = @amenities_json,
      featured = @featured, updated_at = @updated_at
    WHERE id = @id
  `).run({
    ...parsed,
    slug: titleChanged ? uniqueSlug(parsed.title, id) : existing.slug,
    updated_at: nowIso(),
    id,
  });

  audit(req, 'property.update', {
    entityType: 'property', entityId: id,
    details: { status: parsed.status, title: parsed.title },
  });
  return res.json({ property: parseProperty(db.prepare('SELECT * FROM properties WHERE id = ?').get(id)) });
});

router.post('/:id/status', requirePermission('properties:publish'), (req, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status;
  if (!['draft', 'published', 'unpublished'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const existing = db.prepare('SELECT * FROM properties WHERE id = ?').get(id);
  if (!existing || !canManage(req, existing)) return res.status(404).json({ error: 'Property not found' });

  db.prepare('UPDATE properties SET status = ?, updated_at = ? WHERE id = ?').run(status, nowIso(), id);
  audit(req, 'property.status_change', {
    entityType: 'property', entityId: id, details: { from: existing.status, to: status },
  });
  return res.json({ ok: true, status });
});

router.delete('/:id', requirePermission('properties:delete'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM properties WHERE id = ?').get(id);
  if (!existing || !canManage(req, existing)) return res.status(404).json({ error: 'Property not found' });

  db.prepare('DELETE FROM properties WHERE id = ?').run(id);
  audit(req, 'property.delete', {
    entityType: 'property', entityId: id, details: { title: existing.title },
  });
  return res.json({ ok: true });
});

export default router;
