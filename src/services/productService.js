const AppError = require('../errors/AppError');

function createProductService({ productRepository }) {
  function normalize(data) {
    return {
      name: data.name.trim(),
      description: (data.description || '').trim(),
      price: Math.round(data.price * 100) / 100,
      stock: data.stock,
      category: (data.category || 'general').trim().toLowerCase()
    };
  }

  return {
    list(filters) {
      return productRepository.findAll(filters);
    },

    getById(id) {
      const product = productRepository.findById(id);
      if (!product) {
        throw AppError.notFound(`Product with id ${id} not found`);
      }
      return product;
    },

    create(data) {
      return productRepository.create(normalize(data));
    },

    update(id, data) {
      this.getById(id);
      return productRepository.update(id, normalize(data));
    },

    remove(id) {
      this.getById(id);
      if (productRepository.isReferencedByOrders(id)) {
        throw AppError.conflict('Product cannot be deleted because it is part of existing orders');
      }
      productRepository.delete(id);
    }
  };
}

module.exports = createProductService;
