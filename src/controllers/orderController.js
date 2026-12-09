function createOrderController(orderService) {
  return {
    create(req, res) {
      const order = orderService.placeOrder(req.user.id, req.body.items);
      res.status(201).location(`/api/orders/${order.id}`).json({ data: order });
    },

    list(req, res) {
      const orders = orderService.listForUser(req.user);
      res.status(200).json({ data: orders, count: orders.length });
    },

    getById(req, res) {
      res.status(200).json({ data: orderService.getById(req.params.id, req.user) });
    },

    updateStatus(req, res) {
      res.status(200).json({ data: orderService.updateStatus(req.params.id, req.body.status, req.user) });
    },

    remove(req, res) {
      orderService.remove(req.params.id, req.user);
      res.status(204).send();
    }
  };
}

module.exports = createOrderController;
