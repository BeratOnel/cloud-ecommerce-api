const sampleProducts = [
  { name: 'Wireless Mouse', description: 'Ergonomic 2.4 GHz wireless mouse', price: 24.99, stock: 50, category: 'electronics' },
  { name: 'Mechanical Keyboard', description: 'RGB mechanical keyboard with brown switches', price: 79.9, stock: 25, category: 'electronics' },
  { name: 'USB-C Hub', description: '7-in-1 USB-C hub with HDMI and card reader', price: 39.5, stock: 40, category: 'electronics' },
  { name: 'Cotton T-Shirt', description: 'Unisex organic cotton t-shirt', price: 15, stock: 100, category: 'clothing' },
  { name: 'Cloud Computing Basics', description: 'Introductory book on cloud technologies', price: 29.99, stock: 30, category: 'books' }
];

async function seed({ productRepository, productService, authService, admin }) {
  await authService.ensureAdmin({ name: 'Administrator', email: admin.email, password: admin.password });
  if (productRepository.count() === 0) {
    sampleProducts.forEach((product) => productService.create(product));
  }
}

module.exports = { seed, sampleProducts };
