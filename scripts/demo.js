require('dotenv').config();

const baseUrl = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}/api`;
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;

async function call(method, path, { body, token, raw } = {}) {
  const headers = {};
  let payload;
  if (raw !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = raw;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  if (token) {
    headers.Authorization = 'Bearer <token>';
  }
  console.log(`\n>>> ${method} ${path}${token ? '   [Authorization: Bearer <token>]' : ''}`);
  if (payload !== undefined) {
    console.log(`    body: ${payload}`);
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${baseUrl}${path}`, { method, headers, body: payload });
  const text = await response.text();
  console.log(`<<< HTTP ${response.status}`);
  const json = text ? JSON.parse(text) : null;
  if (json) {
    const printable = json.data && json.data.token ? { data: { ...json.data, token: `${json.data.token.slice(0, 24)}...` } } : json;
    console.log(JSON.stringify(printable, null, 2));
  }
  return { status: response.status, json };
}

async function run() {
  const email = `jane${Date.now()}@example.com`;

  await call('GET', '/health');
  await call('POST', '/auth/register', { body: { name: 'Jane Doe', email, password: 'Secret123!' } });
  await call('POST', '/auth/register', { body: { name: 'J', email: 'not-an-email', password: '123' } });
  const customerToken = (await call('POST', '/auth/login', { body: { email, password: 'Secret123!' } })).json.data.token;
  await call('POST', '/auth/login', { body: { email, password: 'WrongPassword' } });
  const adminToken = (await call('POST', '/auth/login', { body: { email: adminEmail, password: adminPassword } })).json.data.token;
  await call('GET', '/auth/me', { token: customerToken });

  await call('GET', '/products?category=books');
  await call('GET', '/products/9999');
  await call('GET', '/products/abc');

  const product = { name: 'Laptop Stand', description: 'Adjustable aluminium stand', price: 34.9, stock: 20, category: 'electronics' };
  await call('POST', '/products', { body: product });
  await call('POST', '/products', { body: product, token: customerToken });
  const created = (await call('POST', '/products', { body: product, token: adminToken })).json.data;
  await call('PUT', `/products/${created.id}`, { body: { ...product, name: 'Laptop Stand Pro', price: 39.9, stock: 15 }, token: adminToken });
  await call('POST', '/products', { body: { name: '', price: -5, stock: 1.5 }, token: adminToken });
  await call('DELETE', `/products/${created.id}`, { token: adminToken });

  await call('GET', '/orders');
  const order = (await call('POST', '/orders', {
    body: { items: [{ productId: 1, quantity: 2 }, { productId: 4, quantity: 1 }] },
    token: customerToken
  })).json.data;
  await call('POST', '/orders', { body: { items: [{ productId: 2, quantity: 1000 }] }, token: customerToken });
  await call('PUT', `/orders/${order.id}/status`, { body: { status: 'paid' }, token: customerToken });
  await call('PUT', `/orders/${order.id}/status`, { body: { status: 'paid' }, token: adminToken });
  await call('PUT', `/orders/${order.id}/status`, { body: { status: 'pending' }, token: adminToken });
  await call('GET', '/orders', { token: customerToken });
  await call('POST', '/auth/login', { raw: '{"email":' });
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
