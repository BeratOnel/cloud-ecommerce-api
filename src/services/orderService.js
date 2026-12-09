const AppError = require('../errors/AppError');

const ALLOWED_TRANSITIONS = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped', 'cancelled'],
  shipped: [],
  cancelled: []
};

function createOrderService({ orderRepository, productRepository, runInTransaction = (work) => work() }) {
  function mergeItems(items) {
    const quantities = new Map();
    for (const item of items) {
      quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
    }
    return [...quantities.entries()].map(([productId, quantity]) => ({ productId, quantity }));
  }

  function restoreStock(order) {
    for (const item of order.items) {
      const product = productRepository.findById(item.productId);
      if (product) {
        productRepository.updateStock(product.id, product.stock + item.quantity);
      }
    }
  }

  function assertCanAccess(order, user) {
    if (user.role !== 'admin' && order.userId !== user.id) {
      throw AppError.forbidden('You can only access your own orders');
    }
  }

  return {
    calculateTotal(lines) {
      const total = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
      return Math.round(total * 100) / 100;
    },

    placeOrder(userId, items) {
      return runInTransaction(() => {
        const lines = mergeItems(items).map(({ productId, quantity }) => {
          const product = productRepository.findById(productId);
          if (!product) {
            throw AppError.notFound(`Product with id ${productId} not found`);
          }
          if (product.stock < quantity) {
            throw AppError.unprocessable('Insufficient stock', [
              { field: 'items', message: `Only ${product.stock} item(s) of "${product.name}" left in stock` }
            ]);
          }
          return { productId, quantity, unitPrice: product.price, currentStock: product.stock };
        });

        for (const line of lines) {
          productRepository.updateStock(line.productId, line.currentStock - line.quantity);
        }

        return orderRepository.create({ userId, total: this.calculateTotal(lines), items: lines });
      });
    },

    listForUser(user) {
      return user.role === 'admin' ? orderRepository.findAll() : orderRepository.findByUser(user.id);
    },

    getById(id, user) {
      const order = orderRepository.findById(id);
      if (!order) {
        throw AppError.notFound(`Order with id ${id} not found`);
      }
      assertCanAccess(order, user);
      return order;
    },

    updateStatus(id, status, user) {
      return runInTransaction(() => {
        const order = this.getById(id, user);
        if (user.role !== 'admin' && status !== 'cancelled') {
          throw AppError.forbidden('Customers can only cancel their orders');
        }
        if (!ALLOWED_TRANSITIONS[order.status].includes(status)) {
          throw AppError.unprocessable(`Cannot change order status from "${order.status}" to "${status}"`);
        }
        if (status === 'cancelled') {
          restoreStock(order);
        }
        return orderRepository.updateStatus(id, status);
      });
    },

    remove(id, user) {
      return runInTransaction(() => {
        const order = this.getById(id, user);
        if (order.status !== 'pending' && order.status !== 'cancelled') {
          throw AppError.unprocessable('Only pending or cancelled orders can be deleted');
        }
        if (order.status === 'pending') {
          restoreStock(order);
        }
        orderRepository.delete(id);
      });
    }
  };
}

module.exports = createOrderService;
