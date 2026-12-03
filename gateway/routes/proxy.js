const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const { resolve } = require("../config/consul");

const router = express.Router();

// prefixe public (via la Gateway) -> nom du service dans Consul -> chemin interne du service
const routes = [
  // Blog (Mohamed Amine) : tout ce qui suit /api/blog est transmis tel quel
  { prefix: "/api/blog", service: "blog-service", rewrite: "" },

  // Users (Nada)
  { prefix: "/api/auth", service: "user-service", rewrite: "/api/auth" },
  { prefix: "/api/users", service: "user-service", rewrite: "/api/users" },
  { prefix: "/api/historiques", service: "user-service", rewrite: "/api/historiques" },

  // Candidatures (Sarra)
  { prefix: "/api/candidatures", service: "candidatures-service", rewrite: "/candidatures" },
  { prefix: "/api/cvs", service: "candidatures-service", rewrite: "/cvs" },

  // Documents et evolutions (Mahad)
  { prefix: "/api/documents", service: "documents-service", rewrite: "/docu/documents" },
  { prefix: "/api/evolutions", service: "documents-service", rewrite: "/evol/evolutions" },

  // Offres (Nour)
  { prefix: "/api/offres", service: "offres-service", rewrite: "/api/offres" },
  { prefix: "/api/domaines", service: "offres-service", rewrite: "/api/domaines" },

  // Matching (Shaima)
  { prefix: "/api/matchings", service: "matching-recommendation-service", rewrite: "/api/matchings" },
  { prefix: "/api/recommendations", service: "matching-recommendation-service", rewrite: "/api/recommendations" },
];

routes.forEach(({ prefix, service, rewrite }) => {
  router.use(
    prefix,
    createProxyMiddleware({
      target: "http://placeholder", // remplace a chaque requete par router()
      changeOrigin: true,
      pathRewrite: { [`^${prefix}`]: rewrite },
      router: () => resolve(service), // demande a Consul une instance saine
      onError: (err, req, res) => {
        console.error(`[gateway] ${service} :`, err.message);
        res.status(502).json({ error: `${service} indisponible` });
      },
    })
  );
});

module.exports = router;

