const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

function createPasswordHasher(rounds = 10) {
  return {
    hash: (password) => bcrypt.hash(password, rounds),
    compare: (password, hash) => bcrypt.compare(password, hash)
  };
}

function createTokenService({ secret, expiresIn }) {
  return {
    sign: (payload) => jwt.sign(payload, secret, { expiresIn }),
    verify: (token) => jwt.verify(token, secret)
  };
}

module.exports = { createPasswordHasher, createTokenService };
