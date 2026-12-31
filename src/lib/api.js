let csrfToken = null;

async function parseResponse(response) {
  const text = await response.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { error: 'Unexpected response' }; }
  return { response, data };
}

async function fetchCsrf() {
  const r = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
  const data = await r.json();
  csrfToken = data.csrfToken;
  return csrfToken;
}

export async function apiFetch(path, options = {}) {
  const { method = 'GET', body, ...rest } = options;
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());

  if (!csrfToken) await fetchCsrf();

  const send = async (token) => {
    const headers = { ...(rest.headers || {}) };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (isMutation) headers['X-CSRF-Token'] = token || '';
    const result = await parseResponse(await fetch(path, {
      method,
      headers,
      credentials: 'same-origin',
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...rest,
    }));
    if (result.data.csrfToken) csrfToken = result.data.csrfToken;
    return result;
  };

  let { response, data } = await send(csrfToken);

  // Refresh the CSRF token and retry transparently once (e.g. after cookie rotation).
  if (response.status === 403 && (data.error?.includes('CSRF') || data.error?.includes('Origin'))) {
    await fetchCsrf();
    if (isMutation) {
      ({ response, data } = await send(csrfToken));
    }
    if (response.status === 403 && (data.error?.includes('CSRF') || data.error?.includes('Origin'))) {
      throw new Error('Security check failed. Please refresh the page and try again.');
    }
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
