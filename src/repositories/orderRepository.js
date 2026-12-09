function createOrderRepository(db) {
  const orderColumns = 'id, user_id AS userId, status, total, created_at AS createdAt, updated_at AS updatedAt';

  function attachItems(order) {
    if (!order) {
      return null;
    }
    const items = db
      .prepare(
        `SELECT oi.product_id AS productId, p.name AS productName, oi.quantity, oi.unit_price AS unitPrice
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = ?
         ORDER BY oi.id`
      )
      .all(order.id);
    return { ...order, items };
  }

  return {
    findById(id) {
      return attachItems(db.prepare(`SELECT ${orderColumns} FROM orders WHERE id = ?`).get(id));
    },

    findByUser(userId) {
      return db
        .prepare(`SELECT ${orderColumns} FROM orders WHERE user_id = ? ORDER BY id DESC`)
        .all(userId)
        .map(attachItems);
    },

    findAll() {
      return db.prepare(`SELECT ${orderColumns} FROM orders ORDER BY id DESC`).all().map(attachItems);
    },

    create({ userId, total, items }) {
      const result = db.prepare('INSERT INTO orders (user_id, total) VALUES (?, ?)').run(userId, total);
      const orderId = Number(result.lastInsertRowid);
      const insertItem = db.prepare(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)'
      );
      for (const item of items) {
        insertItem.run(orderId, item.productId, item.quantity, item.unitPrice);
      }
      return this.findById(orderId);
    },

    updateStatus(id, status) {
      db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
      return this.findById(id);
    },

    delete(id) {
      return db.prepare('DELETE FROM orders WHERE id = ?').run(id).changes > 0;
    }
  };
}

module.exports = createOrderRepository;
