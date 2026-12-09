const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const createOrderService = require('../src/services/orderService');
const AppError = require('../src/errors/AppError');

function createFakes() {
  const products = new Map([
    [1, { id: 1, name: 'Mouse', price: 10.5, stock: 5 }],
    [2, { id: 2, name: 'Keyboard', price: 40, stock: 1 }]
  ]);
  const orders = new Map();
  let nextOrderId = 1;

  const productRepository = {
    findById: (id) => (products.has(id) ? { ...products.get(id) } : null),
    updateStock: (id, stock) => {
      products.get(id).stock = stock;
    }
  };

  const orderRepository = {
    create: ({ userId, total, items }) => {
      const order = {
        id: nextOrderId++,
        userId,
        total,
        status: 'pending',
        items: items.map(({ productId, quantity, unitPrice }) => ({ productId, quantity, unitPrice }))
      };
      orders.set(order.id, order);
      return order;
    },
    findById: (id) => orders.get(id) || null,
    findByUser: (userId) => [...orders.values()].filter((order) => order.userId === userId),
    findAll: () => [...orders.values()],
    updateStatus: (id, status) => {
      orders.get(id).status = status;
      return orders.get(id);
    },
    delete: (id) => orders.delete(id)
  };

  return { products, orders, productRepository, orderRepository };
}

describe('orderService', () => {
  let fakes;
  let service;
  const customer = { id: 7, role: 'customer' };
  const otherCustomer = { id: 8, role: 'customer' };
  const admin = { id: 1, role: 'admin' };

  beforeEach(() => {
    fakes = createFakes();
    service = createOrderService({
      orderRepository: fakes.orderRepository,
      productRepository: fakes.productRepository
    });
  });

  it('calculates the total rounded to two decimals', () => {
    const total = service.calculateTotal([
      { unitPrice: 10.1, quantity: 3 },
      { unitPrice: 0.2, quantity: 1 }
    ]);
    assert.equal(total, 30.5);
  });

  it('places an order, computes the total and decreases stock', () => {
    const order = service.placeOrder(customer.id, [
      { productId: 1, quantity: 2 },
      { productId: 2, quantity: 1 }
    ]);
    assert.equal(order.total, 61);
    assert.equal(order.status, 'pending');
    assert.equal(fakes.products.get(1).stock, 3);
    assert.equal(fakes.products.get(2).stock, 0);
  });

  it('merges duplicate product lines before checking stock', () => {
    assert.throws(
      () => service.placeOrder(customer.id, [
        { productId: 1, quantity: 3 },
        { productId: 1, quantity: 3 }
      ]),
      (error) => error instanceof AppError && error.statusCode === 422
    );
    assert.equal(fakes.products.get(1).stock, 5);
  });

  it('rejects an order for a product that does not exist', () => {
    assert.throws(
      () => service.placeOrder(customer.id, [{ productId: 99, quantity: 1 }]),
      (error) => error instanceof AppError && error.statusCode === 404
    );
  });

  it('forbids a customer from reading another customer order', () => {
    const order = service.placeOrder(customer.id, [{ productId: 1, quantity: 1 }]);
    assert.throws(
      () => service.getById(order.id, otherCustomer),
      (error) => error instanceof AppError && error.statusCode === 403
    );
    assert.equal(service.getById(order.id, admin).id, order.id);
  });

  it('restores stock when an order is cancelled', () => {
    const order = service.placeOrder(customer.id, [{ productId: 1, quantity: 4 }]);
    assert.equal(fakes.products.get(1).stock, 1);
    const cancelled = service.updateStatus(order.id, 'cancelled', customer);
    assert.equal(cancelled.status, 'cancelled');
    assert.equal(fakes.products.get(1).stock, 5);
  });

  it('does not allow customers to mark orders as paid', () => {
    const order = service.placeOrder(customer.id, [{ productId: 1, quantity: 1 }]);
    assert.throws(
      () => service.updateStatus(order.id, 'paid', customer),
      (error) => error instanceof AppError && error.statusCode === 403
    );
  });

  it('rejects invalid status transitions', () => {
    const order = service.placeOrder(customer.id, [{ productId: 1, quantity: 1 }]);
    assert.throws(
      () => service.updateStatus(order.id, 'shipped', admin),
      (error) => error instanceof AppError && error.statusCode === 422
    );
    service.updateStatus(order.id, 'paid', admin);
    assert.equal(service.updateStatus(order.id, 'shipped', admin).status, 'shipped');
  });

  it('deletes a pending order and restores its stock', () => {
    const order = service.placeOrder(customer.id, [{ productId: 2, quantity: 1 }]);
    service.remove(order.id, customer);
    assert.equal(fakes.orders.size, 0);
    assert.equal(fakes.products.get(2).stock, 1);
  });

  it('lists only own orders for customers and all orders for admins', () => {
    service.placeOrder(customer.id, [{ productId: 1, quantity: 1 }]);
    service.placeOrder(otherCustomer.id, [{ productId: 1, quantity: 1 }]);
    assert.equal(service.listForUser(customer).length, 1);
    assert.equal(service.listForUser(admin).length, 2);
  });
});
