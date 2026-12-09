# Cloud E-commerce REST API

A simple product catalogue with orders, built as a cloud-ready REST service.

- **Stack:** Node.js 22.13+ (built-in `node:sqlite`), Express, JWT, bcrypt, Swagger UI
- **Persistence:** SQLite database file (path configured via `DB_PATH`)
- **Architecture:** routes → controllers → services (business logic) → repositories (SQL)
- **Security:** registration and login, JWT bearer tokens, role-based access (`customer`, `admin`)
- **Quality:** input validation with field-level messages, HTTP 400/401/403/404/409/422, global error handler, unit and API tests, secrets in environment variables
- **Docs:** OpenAPI 3 specification served by Swagger UI at `/api-docs`

## Project structure

```
src/
  app.js                 application factory and dependency wiring
  server.js              entry point
  config/env.js          environment configuration
  db/database.js         SQLite connection, schema and transactions
  db/seed.js             admin account and sample products
  repositories/          data access (users, products, orders)
  services/              business logic (auth, products, orders)
  controllers/           HTTP request/response handling
  routes/index.js        endpoint definitions
  middleware/            authentication, validation, error handling
  validators/schemas.js  request body validation rules
  docs/openapi.js        OpenAPI specification
tests/                   unit tests and API tests (node:test)
site/                    static website deployed to AWS S3
Dockerfile               container image for cloud deployment
```

## Data model

| Table         | Columns                                                         | Relations                                   |
|---------------|-----------------------------------------------------------------|---------------------------------------------|
| `users`       | id, name, email, password_hash, role, created_at                | one user has many orders                    |
| `products`    | id, name, description, price, stock, category, timestamps       | one product appears in many order items     |
| `orders`      | id, user_id, status, total, timestamps                          | belongs to a user, has many order items     |
| `order_items` | id, order_id, product_id, quantity, unit_price                  | links orders and products (many-to-many)    |

## Getting started

```bash
git clone https://github.com/BeratOnel/cloud-ecommerce-api.git
cd cloud-ecommerce-api
npm install
cp .env.example .env
npm start
```

The API runs on `http://localhost:3000`, Swagger UI on `http://localhost:3000/api-docs`.

On first start an admin account is created from `ADMIN_EMAIL` / `ADMIN_PASSWORD` and five sample products are inserted.

### Environment variables

| Variable          | Description                              | Example                    |
|-------------------|------------------------------------------|----------------------------|
| `PORT`            | HTTP port                                | `3000`                     |
| `NODE_ENV`        | `development` or `production`            | `development`              |
| `DB_PATH`         | SQLite database file                     | `./data/shop.db`           |
| `JWT_SECRET`      | Secret used to sign tokens (required)    | long random string         |
| `JWT_EXPIRES_IN`  | Token lifetime                           | `1h`                       |
| `ADMIN_EMAIL`     | Seeded admin account email               | `admin@shop.local`         |
| `ADMIN_PASSWORD`  | Seeded admin account password            | `ChangeMe123!`             |

### Running the tests

```bash
npm test
```

### Running with Docker

```bash
docker build -t cloud-ecommerce-api .
docker run -p 3000:3000 -e JWT_SECRET=your-secret -e ADMIN_EMAIL=admin@shop.local -e ADMIN_PASSWORD=ChangeMe123! cloud-ecommerce-api
```

The image can be deployed unchanged to AWS App Runner, ECS/Fargate or Elastic Beanstalk; configuration comes only from environment variables.

## Endpoints

All endpoints are prefixed with `/api`. Protected endpoints need the header `Authorization: Bearer <token>`.

| Method | Path                    | Access          | Description                                   |
|--------|-------------------------|-----------------|-----------------------------------------------|
| GET    | `/health`               | public          | Health check                                  |
| POST   | `/auth/register`        | public          | Register a customer account                   |
| POST   | `/auth/login`           | public          | Log in, returns a JWT                         |
| GET    | `/auth/me`              | authenticated   | Current user profile                          |
| GET    | `/products`             | public          | List products (`?category=`, `?search=`)      |
| GET    | `/products/:id`         | public          | Get one product                               |
| POST   | `/products`             | admin           | Create a product                              |
| PUT    | `/products/:id`         | admin           | Update a product                              |
| DELETE | `/products/:id`         | admin           | Delete a product                              |
| POST   | `/orders`               | authenticated   | Place an order                                |
| GET    | `/orders`               | authenticated   | Own orders (admins see all)                   |
| GET    | `/orders/:id`           | owner or admin  | Get one order                                 |
| PUT    | `/orders/:id/status`    | owner or admin  | Change status (customers may only cancel)     |
| DELETE | `/orders/:id`           | owner or admin  | Delete a pending or cancelled order           |

### Request examples

Register:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"Secret123!"}'
```

Log in:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@example.com","password":"Secret123!"}'
```

Response:

```json
{ "data": { "token": "eyJhbGciOi...", "user": { "id": 2, "name": "Jane Doe", "email": "jane@example.com", "role": "customer" } } }
```

Create a product (admin token):

```bash
curl -X POST http://localhost:3000/api/products \
  -H "Authorization: Bearer <admin-token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Laptop Stand","description":"Adjustable aluminium stand","price":34.9,"stock":20,"category":"electronics"}'
```

Place an order:

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"items":[{"productId":1,"quantity":2},{"productId":4,"quantity":1}]}'
```

Change order status (admin):

```bash
curl -X PUT http://localhost:3000/api/orders/1/status \
  -H "Authorization: Bearer <admin-token>" \
  -H "Content-Type: application/json" \
  -d '{"status":"paid"}'
```

### Error format

Every error uses the same JSON structure:

```json
{
  "error": {
    "status": 422,
    "message": "Validation failed",
    "details": [{ "field": "price", "message": "Price is required and must be a number greater than or equal to 0" }]
  }
}
```

| Code | Meaning                                                              |
|------|----------------------------------------------------------------------|
| 400  | Malformed JSON, body is not an object, or invalid path id            |
| 401  | Missing, invalid or expired token; wrong credentials                 |
| 403  | Authenticated but not allowed (role or ownership)                    |
| 404  | Resource or route not found                                          |
| 409  | Email already registered; product used in orders cannot be deleted   |
| 422  | Validation failed, insufficient stock, invalid status transition     |
| 500  | Unexpected error, handled by the global error handler                |

## Business rules

- Order totals are always calculated on the server from current product prices.
- Placing an order reserves stock inside a database transaction; insufficient stock returns 422 and nothing is changed.
- Duplicate product lines in one order are merged before the stock check.
- Status transitions: `pending → paid | cancelled`, `paid → shipped | cancelled`. Cancelling restores stock.
- Customers can only see and cancel their own orders; admins manage all orders and the catalogue.

## Static website

The `site/` folder contains the project page hosted on AWS S3 static website hosting. It describes the project, lists the endpoints and links to this repository.

Live website: http://cloud-ecommerce-api-site-2026.s3-website.eu-north-1.amazonaws.com
