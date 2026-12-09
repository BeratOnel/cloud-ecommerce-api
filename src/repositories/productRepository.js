function createProductRepository(db) {
  const columns = 'id, name, description, price, stock, category, created_at AS createdAt, updated_at AS updatedAt';

  return {
    findAll({ category, search } = {}) {
      const conditions = [];
      const params = [];
      if (category) {
        conditions.push('category = ?');
        params.push(category);
      }
      if (search) {
        conditions.push('(name LIKE ? OR description LIKE ?)');
        params.push(`%${search}%`, `%${search}%`);
      }
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      return db.prepare(`SELECT ${columns} FROM products ${where} ORDER BY id`).all(...params);
    },

    findById(id) {
      return db.prepare(`SELECT ${columns} FROM products WHERE id = ?`).get(id) || null;
    },

    create({ name, description, price, stock, category }) {
      const result = db
        .prepare('INSERT INTO products (name, description, price, stock, category) VALUES (?, ?, ?, ?, ?)')
        .run(name, description, price, stock, category);
      return this.findById(Number(result.lastInsertRowid));
    },

    update(id, { name, description, price, stock, category }) {
      db.prepare(
        `UPDATE products
         SET name = ?, description = ?, price = ?, stock = ?, category = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(name, description, price, stock, category, id);
      return this.findById(id);
    },

    updateStock(id, stock) {
      db.prepare("UPDATE products SET stock = ?, updated_at = datetime('now') WHERE id = ?").run(stock, id);
    },

    delete(id) {
      return db.prepare('DELETE FROM products WHERE id = ?').run(id).changes > 0;
    },

    isReferencedByOrders(id) {
      return Boolean(db.prepare('SELECT 1 FROM order_items WHERE product_id = ? LIMIT 1').get(id));
    },

    count() {
      return db.prepare('SELECT COUNT(*) AS total FROM products').get().total;
    }
  };
}

module.exports = createProductRepository;
