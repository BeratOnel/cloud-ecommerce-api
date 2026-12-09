const AppError = require('../errors/AppError');

function validateBody(validator) {
  return (req, res, next) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return next(AppError.badRequest('Request body must be a JSON object'));
    }
    const errors = validator(req.body);
    if (errors.length > 0) {
      return next(AppError.unprocessable('Validation failed', errors));
    }
    return next();
  };
}

function validateIdParam(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return next(AppError.badRequest('Path parameter "id" must be a positive integer'));
  }
  req.params.id = id;
  return next();
}

module.exports = { validateBody, validateIdParam };
