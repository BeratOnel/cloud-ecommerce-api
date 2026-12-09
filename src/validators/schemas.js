const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ORDER_STATUSES = ['pending', 'paid', 'shipped', 'cancelled'];

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isNonNegativeNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

function validateRegister(body) {
  const errors = [];
  if (!isNonEmptyString(body.name) || body.name.trim().length < 2) {
    errors.push({ field: 'name', message: 'Name is required and must be at least 2 characters long' });
  }
  if (!isNonEmptyString(body.email) || !EMAIL_PATTERN.test(body.email)) {
    errors.push({ field: 'email', message: 'A valid email address is required' });
  }
  if (typeof body.password !== 'string' || body.password.length < 8) {
    errors.push({ field: 'password', message: 'Password is required and must be at least 8 characters long' });
  }
  return errors;
}

function validateLogin(body) {
  const errors = [];
  if (!isNonEmptyString(body.email)) {
    errors.push({ field: 'email', message: 'Email is required' });
  }
  if (!isNonEmptyString(body.password)) {
    errors.push({ field: 'password', message: 'Password is required' });
  }
  return errors;
}

function validateProduct(body) {
  const errors = [];
  if (!isNonEmptyString(body.name) || body.name.trim().length > 120) {
    errors.push({ field: 'name', message: 'Name is required and must be at most 120 characters long' });
  }
  if (body.description !== undefined && typeof body.description !== 'string') {
    errors.push({ field: 'description', message: 'Description must be a string' });
  }
  if (!isNonNegativeNumber(body.price)) {
    errors.push({ field: 'price', message: 'Price is required and must be a number greater than or equal to 0' });
  }
  if (!isNonNegativeInteger(body.stock)) {
    errors.push({ field: 'stock', message: 'Stock is required and must be an integer greater than or equal to 0' });
  }
  if (body.category !== undefined && !isNonEmptyString(body.category)) {
    errors.push({ field: 'category', message: 'Category must be a non-empty string' });
  }
  return errors;
}

function validateOrder(body) {
  const errors = [];
  if (!Array.isArray(body.items) || body.items.length === 0) {
    errors.push({ field: 'items', message: 'Items must be a non-empty array' });
    return errors;
  }
  body.items.forEach((item, index) => {
    if (!item || !isPositiveInteger(item.productId)) {
      errors.push({ field: `items[${index}].productId`, message: 'productId must be a positive integer' });
    }
    if (!item || !isPositiveInteger(item.quantity)) {
      errors.push({ field: `items[${index}].quantity`, message: 'quantity must be a positive integer' });
    }
  });
  return errors;
}

function validateOrderStatus(body) {
  if (!ORDER_STATUSES.includes(body.status)) {
    return [{ field: 'status', message: `Status must be one of: ${ORDER_STATUSES.join(', ')}` }];
  }
  return [];
}

module.exports = {
  ORDER_STATUSES,
  validateRegister,
  validateLogin,
  validateProduct,
  validateOrder,
  validateOrderStatus
};
