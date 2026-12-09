const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { validateBody, validateIdParam } = require('../middleware/validate');
const {
  validateRegister,
  validateLogin,
  validateProduct,
  validateOrder,
  validateOrderStatus
} = require('../validators/schemas');

function createRouter({ controllers, auth }) {
  const router = express.Router();
  const { authController, productController, orderController } = controllers;
  const { authenticate, requireRole } = auth;

  router.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
  });

  router.post('/auth/register', validateBody(validateRegister), asyncHandler(authController.register));
  router.post('/auth/login', validateBody(validateLogin), asyncHandler(authController.login));
  router.get('/auth/me', authenticate, asyncHandler(authController.me));

  router.get('/products', asyncHandler(productController.list));
  router.get('/products/:id', validateIdParam, asyncHandler(productController.getById));
  router.post(
    '/products',
    authenticate,
    requireRole('admin'),
    validateBody(validateProduct),
    asyncHandler(productController.create)
  );
  router.put(
    '/products/:id',
    authenticate,
    requireRole('admin'),
    validateIdParam,
    validateBody(validateProduct),
    asyncHandler(productController.update)
  );
  router.delete(
    '/products/:id',
    authenticate,
    requireRole('admin'),
    validateIdParam,
    asyncHandler(productController.remove)
  );

  router.post('/orders', authenticate, validateBody(validateOrder), asyncHandler(orderController.create));
  router.get('/orders', authenticate, asyncHandler(orderController.list));
  router.get('/orders/:id', authenticate, validateIdParam, asyncHandler(orderController.getById));
  router.put(
    '/orders/:id/status',
    authenticate,
    validateIdParam,
    validateBody(validateOrderStatus),
    asyncHandler(orderController.updateStatus)
  );
  router.delete('/orders/:id', authenticate, validateIdParam, asyncHandler(orderController.remove));

  return router;
}

module.exports = createRouter;
