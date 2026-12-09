const config = require('./config/env');
const { createDatabase } = require('./db/database');
const { seed } = require('./db/seed');
const createApp = require('./app');

async function start() {
  const db = createDatabase(config.dbPath);
  const { app, services, repositories } = createApp({
    db,
    jwtSecret: config.jwtSecret,
    jwtExpiresIn: config.jwtExpiresIn,
    exposeErrors: config.nodeEnv === 'development'
  });

  await seed({
    productRepository: repositories.productRepository,
    productService: services.productService,
    authService: services.authService,
    admin: { email: config.adminEmail, password: config.adminPassword }
  });

  const server = app.listen(config.port, () => {
    console.log(`E-commerce API listening on http://localhost:${config.port}`);
    console.log(`Swagger UI available at http://localhost:${config.port}/api-docs`);
  });

  const shutdown = () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
