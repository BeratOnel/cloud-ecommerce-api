const AppError = require('../errors/AppError');

function createAuthService({ userRepository, passwordHasher, tokenService }) {
  function toPublicUser(user) {
    return { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt };
  }

  return {
    async register({ name, email, password }) {
      const normalizedEmail = email.trim().toLowerCase();
      if (userRepository.findByEmail(normalizedEmail)) {
        throw AppError.conflict('A user with this email already exists');
      }
      const passwordHash = await passwordHasher.hash(password);
      const user = userRepository.create({ name: name.trim(), email: normalizedEmail, passwordHash });
      return toPublicUser(user);
    },

    async login({ email, password }) {
      const user = userRepository.findByEmail(email.trim().toLowerCase());
      if (!user || !(await passwordHasher.compare(password, user.passwordHash))) {
        throw AppError.unauthorized('Invalid email or password');
      }
      const token = tokenService.sign({ sub: user.id, role: user.role });
      return { token, user: toPublicUser(user) };
    },

    getProfile(userId) {
      const user = userRepository.findById(userId);
      if (!user) {
        throw AppError.notFound('User not found');
      }
      return toPublicUser(user);
    },

    async ensureAdmin({ name, email, password }) {
      if (!email || !password) {
        return null;
      }
      const normalizedEmail = email.trim().toLowerCase();
      const existing = userRepository.findByEmail(normalizedEmail);
      if (existing) {
        return toPublicUser(existing);
      }
      const passwordHash = await passwordHasher.hash(password);
      return toPublicUser(userRepository.create({ name, email: normalizedEmail, passwordHash, role: 'admin' }));
    }
  };
}

module.exports = createAuthService;
