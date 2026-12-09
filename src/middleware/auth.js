const AppError = require('../errors/AppError');

function createAuthMiddleware(tokenService) {
  function authenticate(req, res, next) {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return next(AppError.unauthorized('Missing or malformed Authorization header. Use: Bearer <token>'));
    }
    try {
      const payload = tokenService.verify(token);
      req.user = { id: payload.sub, role: payload.role };
      return next();
    } catch (error) {
      return next(AppError.unauthorized('Invalid or expired token'));
    }
  }

  function requireRole(role) {
    return (req, res, next) => {
      if (!req.user || req.user.role !== role) {
        return next(AppError.forbidden(`This action requires the "${role}" role`));
      }
      return next();
    };
  }

  return { authenticate, requireRole };
}

module.exports = createAuthMiddleware;
