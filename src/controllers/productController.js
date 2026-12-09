function createProductController(productService) {
  return {
    list(req, res) {
      const products = productService.list({ category: req.query.category, search: req.query.search });
      res.status(200).json({ data: products, count: products.length });
    },

    getById(req, res) {
      res.status(200).json({ data: productService.getById(req.params.id) });
    },

    create(req, res) {
      const product = productService.create(req.body);
      res.status(201).location(`/api/products/${product.id}`).json({ data: product });
    },

    update(req, res) {
      res.status(200).json({ data: productService.update(req.params.id, req.body) });
    },

    remove(req, res) {
      productService.remove(req.params.id);
      res.status(204).send();
    }
  };
}

module.exports = createProductController;
