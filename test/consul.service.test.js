const assert = require("node:assert/strict");
const test = require("node:test");
const consulService = require("../services/consul.service");

test("Consul construit les détails du service avec le port actif", () => {
  const details = consulService.getServiceDetails(3000);

  assert.equal(details.Name, "stageconnect-blog");
  assert.equal(details.Address, "127.0.0.1");
  assert.equal(details.Port, 3000);
  assert.equal(details.Check.HTTP, "http://127.0.0.1:3000/health");
  assert.equal(details.Check.Interval, "10s");
});

test("Consul construit des identifiants distincts pour les services document et evolution", () => {
  const document = consulService.getServiceDetails(3000, {
    name: "document",
    health: "/health/documents"
  });
  const evolution = consulService.getServiceDetails(3000, {
    name: "evolution",
    health: "/health/evolutions"
  });

  assert.equal(document.ID, "document-3000");
  assert.equal(document.Check.HTTP, "http://127.0.0.1:3000/health/documents");
  assert.equal(evolution.ID, "evolution-3000");
  assert.equal(evolution.Check.HTTP, "http://127.0.0.1:3000/health/evolutions");
});

test("Consul construit l'URL depuis les variables d'environnement", () => {
  const anciennesValeurs = {
    CONSUL_SCHEME: process.env.CONSUL_SCHEME,
    CONSUL_HOST: process.env.CONSUL_HOST,
    CONSUL_PORT: process.env.CONSUL_PORT
  };

  process.env.CONSUL_SCHEME = "https";
  process.env.CONSUL_HOST = "consul.local";
  process.env.CONSUL_PORT = "8500";

  assert.equal(
    consulService.getConsulBaseUrl(),
    "https://consul.local:8500/v1"
  );

  for (const [cle, valeur] of Object.entries(anciennesValeurs)) {
    if (valeur === undefined) {
      delete process.env[cle];
    } else {
      process.env[cle] = valeur;
    }
  }
});
