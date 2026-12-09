function createAuthController(authService) {
  return {
    async register(req, res) {
      const user = await authService.register(req.body);
      res.status(201).json({ data: user });
    },

    async login(req, res) {
      const result = await authService.login(req.body);
      res.status(200).json({ data: result });
    },

    me(req, res) {
      res.status(200).json({ data: authService.getProfile(req.user.id) });
    }
  };
}

module.exports = createAuthController;
