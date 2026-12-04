const express = require("express");
const proxyRouter = require("./routes/proxy");
const { register } = require("./config/consul");

const PORT = process.env.PORT || 3000;
const app = express();

// pas de express.json() ici : sinon les POST/PUT restent bloques (etape 10 du TP)

// sante de la Gateway (utilisee aussi par Consul)
app.get("/health", (req, res) => {
  res.json({ status: "UP" });
});

app.use("/", proxyRouter);

// route inconnue
app.use((req, res) => {
  res.status(404).json({ error: "Route inconnue" });
});

// erreurs : aucune instance saine (503) ou service injoignable (502)
app.use((err, req, res, next) => {
  const status = err.message.startsWith("Aucune instance") ? 503 : 502;
  console.error("[gateway]", err.message);
  res.status(status).json({ error: err.message });
});

app.listen(PORT, async () => {
  console.log("[gateway] port " + PORT);
  try {
    await register("api-gateway", PORT); // la Gateway apparait dans Consul
  } catch (err) {
    console.log("[Consul] enregistrement impossible : " + err.message);
  }
});
