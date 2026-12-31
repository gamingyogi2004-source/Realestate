import { db } from '../db.js';
import { describeClient } from './rateLimit.js';

/** Append an immutable audit event. Never throws into the request path. */
export function audit(req, action, {
  actorId = req.user?.id ?? null,
  actorEmail = req.user?.email ?? '',
  entityType = '',
  entityId = '',
  status = 'success',
  details = {},
} = {}) {
  try {
    const { ip, userAgent } = describeClient(req);
    db.prepare(`
      INSERT INTO audit_logs (actor_id, actor_email, action, entity_type, entity_id, status, ip_address, user_agent, details_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      actorId,
      actorEmail,
      action,
      entityType,
      String(entityId ?? ''),
      status,
      ip,
      userAgent,
      JSON.stringify(details || {})
    );
  } catch (err) {
    console.error('[audit] failed to write event:', err.message);
  }
}
