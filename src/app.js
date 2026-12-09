const express = require('express');
const swaggerUi = require('swagger-ui-express');
const { transaction } = require('./db/database');
const createUserRepository = require('./repositories/userRepository');
const createProductRepository = require('./repositories/productRepository');
const createOrderRepository = require('./repositories/orderRepository');
const createAuthService = require('./services/authService');
const createProductService = require('./services/productService');
const createOrderService = require('./services/orderService');
const createAuthController = require('./controllers/authController');
const createProductController = require('./controllers/productController');
const createOrderController = require('./controllers/orderController');
const createAuthMiddleware = require('./middleware/auth');
const { notFoundHandler, createErrorHandler } = require('./middleware/errorHandler');
const { createPasswordHasher, createTokenService } = require('./utils/security');
const createRouter = require('./routes');
const openApiSpec = require('./docs/openapi');

function createApp({ db, jwtSecret, jwtExpiresIn = '1h', exposeErrors = false, logger = console }) {
  const userRepository = createUserRepository(db);
  const productRepository = createProductRepository(db);
  const orderRepository = createOrderRepository(db);

  const tokenService = createTokenService({ secret: jwtSecret, expiresIn: jwtExpiresIn });
  const passwordHasher = createPasswordHasher();

  const services = {
    authService: createAuthService({ userRepository, passwordHasher, tokenService }),
    productService: createProductService({ productRepository }),
    orderService: createOrderService({
      orderRepository,
      productRepository,
      runInTransaction: (work) => transaction(db, work)
    })
  };

  const controllers = {
    authController: createAuthController(services.authService),
    productController: createProductController(services.productService),
    orderController: createOrderController(services.orderService)
  };

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    return next();
  });

  app.get('/', (req, res) => res.redirect('/api-docs'));
  app.get('/openapi.json', (req, res) => res.json(openApiSpec));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
  app.use('/api', createRouter({ controllers, auth: createAuthMiddleware(tokenService) }));

  app.use(notFoundHandler);
  app.use(createErrorHandler({ logger, exposeStack: exposeErrors }));

  return { app, services, repositories: { userRepository, productRepository, orderRepository } };
}

module.exports = createApp;
