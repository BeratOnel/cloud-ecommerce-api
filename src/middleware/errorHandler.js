const AppError = require('../errors/AppError');

function notFoundHandler(req, res, next) {
  next(AppError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

function createErrorHandler({ logger = console, exposeStack = false } = {}) {
  return (err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { status: 400, message: 'Malformed JSON in request body' } });
    }

    if (err instanceof AppError) {
      const body = { error: { status: err.statusCode, message: err.message } };
      if (err.details) {
        body.error.details = err.details;
      }
      return res.status(err.statusCode).json(body);
    }

    logger.error(err);
    const body = { error: { status: 500, message: 'Internal server error' } };
    if (exposeStack) {
      body.error.stack = err.stack;
    }
    return res.status(500).json(body);
  };
}

module.exports = { notFoundHandler, createErrorHandler };
