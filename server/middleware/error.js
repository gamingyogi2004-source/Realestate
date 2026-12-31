import { config } from '../config.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Resource not found' });
}

export function errorHandler(err, req, res, _next) {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body too large' });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON body' });
  }
  if (err?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ error: 'A record with that unique value already exists' });
  }
  if (err?.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return res.status(400).json({ error: 'Referenced record does not exist' });
  }

  console.error('[error]', req.method, req.path, err);
  return res.status(500).json({
    error: 'Internal server error',
    ...(config.isProd ? {} : { detail: err.message }),
  });
}
