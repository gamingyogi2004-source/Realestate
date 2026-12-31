import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurelia-test-'));
process.env.DATABASE_PATH = path.join(tmpDir, 'test.db');
process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4'; // faster test hashing

const { createApp } = await import('../server/app.js');
const seed = (await import('../server/seed.js')).default;
const request = (await import('supertest')).default;

let app;

before(async () => {
  await seed();
  app = createApp();
});

after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

/** Helper that logs in and returns { agent, csrf } */
async function login(email, password) {
  const agent = request.agent(app);
  const csrfRes = await agent.get('/api/auth/csrf');
  const csrf = csrfRes.body.csrfToken;
  const res = await agent.post('/api/auth/login')
    .set('X-CSRF-Token', csrf)
    .send({ email, password });
  assert.equal(res.status, 200, `login failed for ${email}: ${JSON.stringify(res.body)}`);
  return { agent, csrf: res.body.csrfToken };
}

test('CSRF protection rejects state-changing requests without a token', async () => {
  const res = await request(app).post('/api/auth/login').send({ email: 'a@b.com', password: 'x' });
  assert.equal(res.status, 403);
  assert.match(res.body.error, /CSRF/i);
});

test('CSRF works without a browser cookie (blocked third-party cookie / embedded preview)', async () => {
  const csrfRes = await request(app).get('/api/auth/csrf');
  const token = csrfRes.body.csrfToken;
  assert.ok(token);
  // No CSRF cookie sent back — server-side issued-token store validates it.
  const login = await request(app).post('/api/auth/login')
    .set('X-CSRF-Token', token)
    .send({ email: 'admin@aurelia.estates', password: 'Admin@2026Secure!' });
  assert.equal(login.status, 200);
  assert.ok(login.body.csrfToken);

  const forged = await request(app).post('/api/auth/login')
    .set('X-CSRF-Token', 'a'.repeat(64))
    .send({ email: 'admin@aurelia.estates', password: 'Admin@2026Secure!' });
  assert.equal(forged.status, 403);
});

test('public property endpoints work and support filtering', async () => {
  const res = await request(app).get('/api/properties?city=Lisbon&limit=5');
  assert.equal(res.status, 200);
  assert.ok(res.body.items.length > 0);
  assert.ok(res.body.items.every((p) => p.city === 'Lisbon' && p.status === 'published'));
});

test('registration creates a customer with least privilege', async () => {
  const agent = request.agent(app);
  const csrf = (await agent.get('/api/auth/csrf')).body.csrfToken;
  const res = await agent.post('/api/auth/register')
    .set('X-CSRF-Token', csrf)
    .send({ name: 'Test Client', email: 'newclient@example.com', password: 'StrongPass123!' });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'customer');
  assert.deepEqual(res.body.user.permissions, ['favorites:read']);
});

test('customer is forbidden from admin endpoints', async () => {
  const { agent, csrf } = await login('customer@aurelia.estates', 'Customer@2026Secure!');
  for (const url of ['/api/admin/overview', '/api/admin/users', '/api/admin/roles', '/api/admin/audit', '/api/admin/properties']) {
    const res = await agent.get(url).set('X-CSRF-Token', csrf);
    assert.equal(res.status, 403, `expected 403 for ${url}`);
  }
  const create = await agent.post('/api/admin/properties')
    .set('X-CSRF-Token', csrf)
    .send({ title: 'Unauthorized' });
  assert.equal(create.status, 403);
});

test('agent can create and publish own listing, cannot manage users or roles', async () => {
  const { agent, csrf } = await login('agent@aurelia.estates', 'Agent@2026Secure!');
  const denied = await agent.get('/api/admin/users');
  assert.equal(denied.status, 403);

  const payload = {
    title: 'Casa Teste Agent',
    subtitle: 'A test home',
    description: 'A sufficiently long architectural description for validation purposes.',
    price: 1200000, listingType: 'sale', propertyType: 'villa',
    bedrooms: 3, bathrooms: 2, areaSqm: 210, city: 'Lisbon',
    images: ['/images/hero-architecture.jpg'], amenities: ['Sea view'],
  };
  const created = await agent.post('/api/admin/properties').set('X-CSRF-Token', csrf).send(payload);
  assert.equal(created.status, 201);
  const id = created.body.property.id;
  assert.equal(created.body.property.status, 'draft');

  const pub = await agent.post(`/api/admin/properties/${id}/status`)
    .set('X-CSRF-Token', csrf).send({ status: 'published' });
  assert.equal(pub.status, 200);

  const publicView = await request(app).get(`/api/properties/${created.body.property.slug}`);
  assert.equal(publicView.status, 200);
});

test('agent cannot modify another owner listing', async () => {
  const { agent, csrf } = await login('agent@aurelia.estates', 'Agent@2026Secure!');
  const res = await agent.patch('/api/admin/properties/1')
    .set('X-CSRF-Token', csrf).send({ title: 'Hijacked' });
  assert.equal(res.status, 404);
});

test('admin can manage users, roles, and listings; audit log records actions', async () => {
  const { agent, csrf } = await login('admin@aurelia.estates', 'Admin@2026Secure!');
  const users = await agent.get('/api/admin/users');
  assert.equal(users.status, 200);
  assert.ok(users.body.items.length >= 4);

  const roles = await agent.get('/api/admin/roles');
  assert.equal(roles.status, 200);
  assert.ok(roles.body.permissions.length >= 15);

  const audit = await agent.get('/api/admin/audit');
  assert.equal(audit.status, 200);
  assert.ok(audit.body.items.some((e) => e.action === 'auth.login'));

  const created = await agent.post('/api/admin/properties')
    .set('X-CSRF-Token', csrf)
    .send({
      title: 'Admin Villa', description: 'A long enough description for an admin-created property.',
      price: 2000000, listingType: 'sale', propertyType: 'villa', bedrooms: 4, bathrooms: 3,
      areaSqm: 300, city: 'Porto', images: ['/images/villa-pool.jpg'], amenities: [],
    });
  assert.equal(created.status, 201);
  const del = await agent.delete(`/api/admin/properties/${created.body.property.id}`).set('X-CSRF-Token', csrf);
  assert.equal(del.status, 200);
});

test('input validation and SQL injection strings are safely neutralized', async () => {
  const sqli = await request(app).get("/api/properties?q=' OR '1'='1");
  assert.equal(sqli.status, 200);
  assert.equal(sqli.body.items.length, 0);

  const bad = await request(app).get('/api/properties?minPrice=-999');
  assert.equal(bad.status, 400);
});

test('password reset flow invalidates token after use', async () => {
  const agent = request.agent(app);
  const csrf = (await agent.get('/api/auth/csrf')).body.csrfToken;
  const req = await agent.post('/api/auth/forgot-password')
    .set('X-CSRF-Token', csrf).send({ email: 'customer@aurelia.estates' });
  assert.equal(req.status, 200);
  assert.ok(req.body.devResetUrl);
  const token = new URL(req.body.devResetUrl).searchParams.get('token');

  const reset = await agent.post('/api/auth/reset-password')
    .set('X-CSRF-Token', csrf).send({ token, password: 'NewSecurePass123!' });
  assert.equal(reset.status, 200);

  const reuse = await agent.post('/api/auth/reset-password')
    .set('X-CSRF-Token', csrf).send({ token, password: 'AnotherPass123!' });
  assert.equal(reuse.status, 400);
});
