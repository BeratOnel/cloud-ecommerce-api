const errorResponse = (description) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } }
});

const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', minimum: 1 }
};

const secured = [{ bearerAuth: [] }];

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Cloud E-commerce REST API',
    version: '1.0.0',
    description:
      'A simple product catalogue with orders. Layered architecture (routes, controllers, services, repositories), SQLite persistence, JWT authentication, input validation and global error handling.'
  },
  servers: [{ url: '/api', description: 'Current server' }],
  tags: [
    { name: 'Health' },
    { name: 'Auth', description: 'Registration and login' },
    { name: 'Products', description: 'Product catalogue (write operations require the admin role)' },
    { name: 'Orders', description: 'Orders of the authenticated user' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              status: { type: 'integer', example: 422 },
              message: { type: 'string', example: 'Validation failed' },
              details: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { field: { type: 'string' }, message: { type: 'string' } }
                }
              }
            }
          }
        }
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 2 },
          name: { type: 'string', example: 'Jane Doe' },
          email: { type: 'string', example: 'jane@example.com' },
          role: { type: 'string', enum: ['customer', 'admin'] },
          createdAt: { type: 'string' }
        }
      },
      RegisterInput: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'Jane Doe' },
          email: { type: 'string', example: 'jane@example.com' },
          password: { type: 'string', minLength: 8, example: 'Secret123!' }
        }
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', example: 'jane@example.com' },
          password: { type: 'string', example: 'Secret123!' }
        }
      },
      Product: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Wireless Mouse' },
          description: { type: 'string', example: 'Ergonomic 2.4 GHz wireless mouse' },
          price: { type: 'number', example: 24.99 },
          stock: { type: 'integer', example: 50 },
          category: { type: 'string', example: 'electronics' },
          createdAt: { type: 'string' },
          updatedAt: { type: 'string' }
        }
      },
      ProductInput: {
        type: 'object',
        required: ['name', 'price', 'stock'],
        properties: {
          name: { type: 'string', example: 'Laptop Stand' },
          description: { type: 'string', example: 'Adjustable aluminium laptop stand' },
          price: { type: 'number', minimum: 0, example: 34.9 },
          stock: { type: 'integer', minimum: 0, example: 20 },
          category: { type: 'string', example: 'electronics' }
        }
      },
      OrderItem: {
        type: 'object',
        properties: {
          productId: { type: 'integer', example: 1 },
          productName: { type: 'string', example: 'Wireless Mouse' },
          quantity: { type: 'integer', example: 2 },
          unitPrice: { type: 'number', example: 24.99 }
        }
      },
      Order: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          userId: { type: 'integer', example: 2 },
          status: { type: 'string', enum: ['pending', 'paid', 'shipped', 'cancelled'] },
          total: { type: 'number', example: 49.98 },
          items: { type: 'array', items: { $ref: '#/components/schemas/OrderItem' } },
          createdAt: { type: 'string' },
          updatedAt: { type: 'string' }
        }
      },
      OrderInput: {
        type: 'object',
        required: ['items'],
        properties: {
          items: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              required: ['productId', 'quantity'],
              properties: {
                productId: { type: 'integer', example: 1 },
                quantity: { type: 'integer', minimum: 1, example: 2 }
              }
            }
          }
        }
      },
      StatusInput: {
        type: 'object',
        required: ['status'],
        properties: { status: { type: 'string', enum: ['pending', 'paid', 'shipped', 'cancelled'], example: 'paid' } }
      }
    }
  },
  paths: {
    '/health': {
      get: { tags: ['Health'], summary: 'Service health check', responses: { 200: { description: 'Service is up' } } }
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new customer account',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterInput' } } } },
        responses: {
          201: { description: 'User created', content: { 'application/json': { schema: { type: 'object', properties: { data: { $ref: '#/components/schemas/User' } } } } } },
          400: errorResponse('Malformed JSON body'),
          409: errorResponse('Email already registered'),
          422: errorResponse('Validation failed')
        }
      }
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in and receive a JWT access token',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginInput' } } } },
        responses: {
          200: { description: 'Returns { data: { token, user } }' },
          401: errorResponse('Invalid email or password'),
          422: errorResponse('Validation failed')
        }
      }
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Profile of the authenticated user',
        security: secured,
        responses: { 200: { description: 'Current user' }, 401: errorResponse('Not authenticated') }
      }
    },
    '/products': {
      get: {
        tags: ['Products'],
        summary: 'List products',
        parameters: [
          { name: 'category', in: 'query', schema: { type: 'string' }, example: 'electronics' },
          { name: 'search', in: 'query', schema: { type: 'string' }, example: 'mouse' }
        ],
        responses: { 200: { description: 'List of products' } }
      },
      post: {
        tags: ['Products'],
        summary: 'Create a product (admin)',
        security: secured,
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ProductInput' } } } },
        responses: {
          201: { description: 'Product created' },
          401: errorResponse('Not authenticated'),
          403: errorResponse('Admin role required'),
          422: errorResponse('Validation failed')
        }
      }
    },
    '/products/{id}': {
      parameters: [idParam],
      get: {
        tags: ['Products'],
        summary: 'Get a product by id',
        responses: {
          200: { description: 'Product', content: { 'application/json': { schema: { type: 'object', properties: { data: { $ref: '#/components/schemas/Product' } } } } } },
          400: errorResponse('Invalid id'),
          404: errorResponse('Product not found')
        }
      },
      put: {
        tags: ['Products'],
        summary: 'Replace a product (admin)',
        security: secured,
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ProductInput' } } } },
        responses: {
          200: { description: 'Product updated' },
          401: errorResponse('Not authenticated'),
          403: errorResponse('Admin role required'),
          404: errorResponse('Product not found'),
          422: errorResponse('Validation failed')
        }
      },
      delete: {
        tags: ['Products'],
        summary: 'Delete a product (admin)',
        security: secured,
        responses: {
          204: { description: 'Product deleted' },
          404: errorResponse('Product not found'),
          409: errorResponse('Product is used in existing orders')
        }
      }
    },
    '/orders': {
      get: {
        tags: ['Orders'],
        summary: 'List own orders (admins see all orders)',
        security: secured,
        responses: { 200: { description: 'List of orders' }, 401: errorResponse('Not authenticated') }
      },
      post: {
        tags: ['Orders'],
        summary: 'Place an order; stock is reserved and the total is calculated by the server',
        security: secured,
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/OrderInput' } } } },
        responses: {
          201: { description: 'Order created', content: { 'application/json': { schema: { type: 'object', properties: { data: { $ref: '#/components/schemas/Order' } } } } } },
          401: errorResponse('Not authenticated'),
          404: errorResponse('Product not found'),
          422: errorResponse('Validation failed or insufficient stock')
        }
      }
    },
    '/orders/{id}': {
      parameters: [idParam],
      get: {
        tags: ['Orders'],
        summary: 'Get an order by id',
        security: secured,
        responses: {
          200: { description: 'Order' },
          403: errorResponse('Order belongs to another user'),
          404: errorResponse('Order not found')
        }
      },
      delete: {
        tags: ['Orders'],
        summary: 'Delete a pending or cancelled order (stock of pending orders is restored)',
        security: secured,
        responses: {
          204: { description: 'Order deleted' },
          404: errorResponse('Order not found'),
          422: errorResponse('Order cannot be deleted in its current status')
        }
      }
    },
    '/orders/{id}/status': {
      parameters: [idParam],
      put: {
        tags: ['Orders'],
        summary: 'Change order status (admins: any valid transition, customers: cancel only)',
        security: secured,
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/StatusInput' } } } },
        responses: {
          200: { description: 'Order updated' },
          403: errorResponse('Not allowed'),
          404: errorResponse('Order not found'),
          422: errorResponse('Invalid status or transition')
        }
      }
    }
  }
};
