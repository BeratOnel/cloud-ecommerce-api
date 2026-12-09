const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createDatabase } = require('../src/db/database');
const { seed } = require('../src/db/seed');
const createApp = require('../src/app');

describe('HTTP API', () => {
  let server;
  let baseUrl;
  let adminToken;
  let customerToken;

  async function request(method, path, { body, token, raw } = {}) {
    const headers = {};
    if (body !== undefined || raw !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: raw !== undefined ? raw : body !== undefined ? JSON.stringify(body) : undefined
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }

  before(async () => {
    const db = createDatabase(':memory:');
    const { app, services, repositories } = createApp({ db, jwtSecret: 'test-secret', logger: { error() {} } });
    await seed({
      productRepository: repositories.productRepository,
      productService: services.productService,
      authService: services.authService,
      admin: { email: 'admin@test.local', password: 'AdminPass123' }
    });
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}/api`;

    adminToken = (await request('POST', '/auth/login', { body: { email: 'admin@test.local', password: 'AdminPass123' } }))
      .body.data.token;
    await request('POST', '/auth/register', { body: { name: 'Jane', email: 'jane@test.local', password: 'Secret123!' } });
    customerToken = (await request('POST', '/auth/login', { body: { email: 'jane@test.local', password: 'Secret123!' } }))
      .body.data.token;
  });

  after(() => server.close());

  it('returns 422 with field details for invalid input', async () => {
    const res = await request('POST', '/auth/register', { body: { name: 'J', email: 'bad', password: '1' } });
    assert.equal(res.status, 422);
    assert.equal(res.body.error.details.length, 3);
  });

  it('returns 400 for malformed JSON and invalid ids', async () => {
    assert.equal((await request('POST', '/auth/login', { raw: '{"email":' })).status, 400);
    assert.equal((await request('GET', '/products/abc')).status, 400);
  });

  it('returns 404 for unknown products and routes', async () => {
    assert.equal((await request('GET', '/products/9999')).status, 404);
    assert.equal((await request('GET', '/unknown')).status, 404);
  });

  it('protects write endpoints from anonymous and non-admin users', async () => {
    const product = { name: 'Desk Lamp', price: 19.9, stock: 5 };
    assert.equal((await request('POST', '/products', { body: product })).status, 401);
    assert.equal((await request('POST', '/products', { body: product, token: customerToken })).status, 403);
    assert.equal((await request('GET', '/orders')).status, 401);
  });

  it('supports full product CRUD for admins', async () => {
    const created = await request('POST', '/products', {
      token: adminToken,
      body: { name: 'Desk Lamp', price: 19.9, stock: 5, category: 'home' }
    });
    assert.equal(created.status, 201);
    const id = created.body.data.id;

    const updated = await request('PUT', `/products/${id}`, {
      token: adminToken,
      body: { name: 'LED Desk Lamp', price: 21.5, stock: 8, category: 'home' }
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.name, 'LED Desk Lamp');

    assert.equal((await request('DELETE', `/products/${id}`, { token: adminToken })).status, 204);
    assert.equal((await request('GET', `/products/${id}`)).status, 404);
  });

  it('runs a complete order scenario', async () => {
    const placed = await request('POST', '/orders', {
      token: customerToken,
      body: { items: [{ productId: 1, quantity: 2 }, { productId: 4, quantity: 1 }] }
    });
    assert.equal(placed.status, 201);
    assert.equal(placed.body.data.total, 64.98);
    assert.equal((await request('GET', '/products/1')).body.data.stock, 48);

    const orderId = placed.body.data.id;
    const paid = await request('PUT', `/orders/${orderId}/status`, { token: adminToken, body: { status: 'paid' } });
    assert.equal(paid.body.data.status, 'paid');

    const mine = await request('GET', '/orders', { token: customerToken });
    assert.equal(mine.body.count, 1);

    const tooMany = await request('POST', '/orders', {
      token: customerToken,
      body: { items: [{ productId: 2, quantity: 1000 }] }
    });
    assert.equal(tooMany.status, 422);
  });
});
