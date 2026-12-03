const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { resolve } = require('../config/consul');

const router = express.Router();

const routes = [
  { prefix: '/api/users', service: 'user-service', rewrite: '/users' },
  { prefix: '/api/products', service: 'product-service', rewrite: '/products' },
];

routes.forEach(({ prefix, service, rewrite }) => {
  router.use(prefix, async (req, res, next) => {
    try {
      req.gatewayTarget = await resolve(service);
      next();
    } catch (err) {
      next(err);
    }
  }, createProxyMiddleware({
    target: 'http://placeholder',
    changeOrigin: true,
    pathRewrite: { [`^${prefix}`]: rewrite },
    router: (req) => req.gatewayTarget,
    onError: (err, req, res) => {
      console.error(`[gateway] ${service} :`, err.message);

      if (res.headersSent) {
        res.destroy(err);
        return;
      }

      res.status(502).json({ error: `${service} indisponible` });
    },
  }));
});

module.exports = router;
