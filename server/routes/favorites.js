import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { parseProperty } from '../utils/properties.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT p.*, u.name AS agent_name FROM favorites f
    JOIN properties p ON p.id = f.property_id
    LEFT JOIN users u ON u.id = p.owner_id
    WHERE f.user_id = ? AND p.status = 'published'
    ORDER BY f.created_at DESC
  `).all(req.user.id);
  return res.json({ items: rows.map(parseProperty) });
});

router.post('/:propertyId', (req, res) => {
  const propertyId = Number(req.params.propertyId);
  const property = db.prepare("SELECT id FROM properties WHERE id = ? AND status = 'published'").get(propertyId);
  if (!property) return res.status(404).json({ error: 'Property not found' });
  db.prepare('INSERT OR IGNORE INTO favorites (user_id, property_id) VALUES (?, ?)').run(req.user.id, propertyId);
  return res.json({ favorite: true });
});

router.delete('/:propertyId', (req, res) => {
  db.prepare('DELETE FROM favorites WHERE user_id = ? AND property_id = ?').run(req.user.id, Number(req.params.propertyId));
  return res.json({ favorite: false });
});

export default router;
