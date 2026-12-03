const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

// Consul appelle cette route toutes les 10 secondes pour savoir si le service va bien
// 200 = en bonne sante, 503 = MongoDB indisponible
router.get("/health", (req, res) => {
  const ok = mongoose.connection.readyState === 1; // 1 = MongoDB connecte
  res.status(ok ? 200 : 503).json({
    service: "blog-service",
    status: ok ? "UP" : "DOWN",
  });
});

module.exports = router;
