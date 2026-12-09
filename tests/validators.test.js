const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  validateRegister,
  validateProduct,
  validateOrder,
  validateOrderStatus
} = require('../src/validators/schemas');

describe('validators', () => {
  it('accepts a valid registration', () => {
    assert.deepEqual(validateRegister({ name: 'Jane', email: 'jane@example.com', password: 'Secret123!' }), []);
  });

  it('reports every invalid registration field', () => {
    const fields = validateRegister({ name: 'J', email: 'not-an-email', password: '123' }).map((e) => e.field);
    assert.deepEqual(fields, ['name', 'email', 'password']);
  });

  it('rejects negative prices and fractional stock', () => {
    const fields = validateProduct({ name: 'Item', price: -1, stock: 1.5 }).map((e) => e.field);
    assert.deepEqual(fields, ['price', 'stock']);
  });

  it('requires a non-empty list of order items with positive integers', () => {
    assert.equal(validateOrder({ items: [] })[0].field, 'items');
    const fields = validateOrder({ items: [{ productId: 0, quantity: 'two' }] }).map((e) => e.field);
    assert.deepEqual(fields, ['items[0].productId', 'items[0].quantity']);
  });

  it('accepts only known order statuses', () => {
    assert.deepEqual(validateOrderStatus({ status: 'paid' }), []);
    assert.equal(validateOrderStatus({ status: 'lost' }).length, 1);
  });
});
