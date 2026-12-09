const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const createProductService = require('../src/services/productService');
const AppError = require('../src/errors/AppError');

describe('productService', () => {
  let store;
  let referenced;
  let service;

  beforeEach(() => {
    store = new Map();
    referenced = new Set();
    let nextId = 1;
    const productRepository = {
      findAll: () => [...store.values()],
      findById: (id) => store.get(id) || null,
      create: (data) => {
        const product = { id: nextId++, ...data };
        store.set(product.id, product);
        return product;
      },
      update: (id, data) => {
        store.set(id, { id, ...data });
        return store.get(id);
      },
      delete: (id) => store.delete(id),
      isReferencedByOrders: (id) => referenced.has(id)
    };
    service = createProductService({ productRepository });
  });

  it('normalizes product data on create', () => {
    const product = service.create({ name: '  Lamp ', price: 12.345, stock: 3, category: ' Home ' });
    assert.deepEqual(product, { id: 1, name: 'Lamp', description: '', price: 12.35, stock: 3, category: 'home' });
  });

  it('uses the default category when none is given', () => {
    assert.equal(service.create({ name: 'Pen', price: 1, stock: 1 }).category, 'general');
  });

  it('throws 404 for a missing product', () => {
    assert.throws(() => service.getById(42), (error) => error instanceof AppError && error.statusCode === 404);
    assert.throws(
      () => service.update(42, { name: 'X', price: 1, stock: 1 }),
      (error) => error instanceof AppError && error.statusCode === 404
    );
  });

  it('refuses to delete a product that is part of an order', () => {
    const product = service.create({ name: 'Cable', price: 5, stock: 10 });
    referenced.add(product.id);
    assert.throws(() => service.remove(product.id), (error) => error instanceof AppError && error.statusCode === 409);
    assert.ok(store.has(product.id));
  });

  it('deletes an unreferenced product', () => {
    const product = service.create({ name: 'Cable', price: 5, stock: 10 });
    service.remove(product.id);
    assert.equal(store.size, 0);
  });
});
