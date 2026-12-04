const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

// Consul appelle cette route toutes les 10 secondes : 200 = en bonne sante, 503 = MongoDB indisponible
router.get("/health", (req, res) => {
  const ok = mongoose.connection.readyState === 1;
  res.status(ok ? 200 : 503).json({ service: "candidatures-service", status: ok ? "UP" : "DOWN" });
});

module.exports = router;
