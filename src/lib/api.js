let csrfToken = null;

export async function apiFetch(path, options = {}) {
  const { method = 'GET', body, ...rest } = options;
  if (!csrfToken) {
    try {
      const r = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
      const data = await r.json();
      csrfToken = data.csrfToken;
    } catch {
      // retry on mutating request below
    }
  }

  const headers = { ...(rest.headers || {}) };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())) {
    headers['X-CSRF-Token'] = csrfToken || '';
  }

  const response = await fetch(path, {
    method,
    headers,
    credentials: 'same-origin',
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  });

  const text = await response.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { error: 'Unexpected response' }; }

  // CSRF cookie may have been rotated (login/logout)
  if (data.csrfToken) csrfToken = data.csrfToken;
  if (response.status === 403 && data.error?.includes('CSRF')) {
    const r = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
    const fresh = await r.json();
    csrfToken = fresh.csrfToken;
    throw new Error('Security token refreshed. Please try again.');
  }
  if (!response.ok) {
    const err = new Error(data.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.details = data.details;
    throw err;
  }
  return data;
}

export function formatPrice(price, listingType = 'sale') {
  const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(price);
  return listingType === 'rent' ? `€${formatted} / mo` : `€${formatted}`;
}

export function formatDate(date) {
  if (!date) return '—';
  const d = new Date(date.endsWith('Z') ? date : date + 'Z');
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function titleCase(str) {
  return String(str || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
