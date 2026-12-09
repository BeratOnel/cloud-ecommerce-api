function createUserRepository(db) {
  const columns = 'id, name, email, password_hash AS passwordHash, role, created_at AS createdAt';

  return {
    findByEmail(email) {
      return db.prepare(`SELECT ${columns} FROM users WHERE email = ?`).get(email) || null;
    },

    findById(id) {
      return db.prepare(`SELECT ${columns} FROM users WHERE id = ?`).get(id) || null;
    },

    create({ name, email, passwordHash, role = 'customer' }) {
      const result = db
        .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
        .run(name, email, passwordHash, role);
      return this.findById(Number(result.lastInsertRowid));
    }
  };
}

module.exports = createUserRepository;
