import { Router } from 'express';
import { db } from '../db.js';
import { validate } from '../middleware/validate.js';
import { propertyQuerySchema } from '../validation/schemas.js';
import { parseProperty } from '../utils/properties.js';

const router = Router();

router.get('/', validate(propertyQuerySchema, 'query'), (req, res) => {
  const f = req.query;
  const where = ["p.status = 'published'"];
  const params = [];

  if (f.q) {
    where.push('(p.title LIKE ? OR p.subtitle LIKE ? OR p.city LIKE ? OR p.neighborhood LIKE ? OR p.description LIKE ?)');
    const like = `%${f.q}%`;
    params.push(like, like, like, like, like);
  }
  if (f.type !== 'all') { where.push('p.property_type = ?'); params.push(f.type); }
  if (f.listing !== 'all') { where.push('p.listing_type = ?'); params.push(f.listing); }
  if (f.city !== 'all') { where.push('p.city = ?'); params.push(f.city); }
  if (f.minPrice !== undefined) { where.push('p.price >= ?'); params.push(f.minPrice); }
  if (f.maxPrice !== undefined) { where.push('p.price <= ?'); params.push(f.maxPrice); }
  if (f.bedrooms !== undefined) { where.push('p.bedrooms >= ?'); params.push(f.bedrooms); }
  if (f.bathrooms !== undefined) { where.push('p.bathrooms >= ?'); params.push(f.bathrooms); }
  if (f.amenity) { where.push('p.amenities_json LIKE ?'); params.push(`%"${f.amenity}"%`); }

  const order = {
    newest: 'p.created_at DESC, p.id DESC',
    'price-asc': 'p.price ASC',
    'price-desc': 'p.price DESC',
    popular: 'p.views DESC, p.featured DESC',
    'area-desc': 'p.area_sqm DESC',
  }[f.sort] || 'p.created_at DESC';

  const whereSql = where.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) AS count FROM properties p WHERE ${whereSql}`).get(...params).count;
  const offset = (f.page - 1) * f.limit;
  const rows = db.prepare(`
    SELECT p.*, u.name AS agent_name
    FROM properties p LEFT JOIN users u ON u.id = p.owner_id
    WHERE ${whereSql}
    ORDER BY ${order}
    LIMIT ? OFFSET ?
  `).all(...params, f.limit, offset);

  res.json({
    items: rows.map(parseProperty),
    pagination: { page: f.page, limit: f.limit, total, pages: Math.max(1, Math.ceil(total / f.limit)) },
  });
});

router.get('/featured', (_req, res) => {
  const rows = db.prepare(`
    SELECT p.*, u.name AS agent_name FROM properties p
    LEFT JOIN users u ON u.id = p.owner_id
    WHERE p.status = 'published' AND p.featured = 1
    ORDER BY p.id ASC LIMIT 6
  `).all();
  res.json({ items: rows.map(parseProperty) });
});

router.get('/:slug', (req, res) => {
  const row = db.prepare(`
    SELECT p.*, u.name AS agent_name FROM properties p
    LEFT JOIN users u ON u.id = p.owner_id
    WHERE p.slug = ?
  `).get(req.params.slug);
  if (!row || row.status !== 'published') {
    return res.status(404).json({ error: 'Property not found' });
  }

  // Only increment views once per session to avoid inflating counts
  if (!req.sessionId) {
    db.prepare('UPDATE properties SET views = views + 1 WHERE id = ?').run(row.id);
    row.views += 1;
  }

  const similar = db.prepare(`
    SELECT p.*, u.name AS agent_name FROM properties p
    LEFT JOIN users u ON u.id = p.owner_id
    WHERE p.status = 'published' AND p.id != ? AND (p.city = ? OR p.property_type = ?)
    ORDER BY p.featured DESC, p.id ASC LIMIT 3
  `).all(row.id, row.city, row.property_type);

  let isFavorite = false;
  if (req.user) {
    isFavorite = Boolean(db.prepare('SELECT 1 FROM favorites WHERE user_id = ? AND property_id = ?')
      .get(req.user.id, row.id));
  }

  return res.json({ property: parseProperty(row), similar: similar.map(parseProperty), isFavorite });
});

export default router;
