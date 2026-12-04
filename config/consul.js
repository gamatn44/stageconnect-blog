const Consul = require("consul");
const os = require("os");

const consul = new Consul({
  host: process.env.CONSUL_HOST || "localhost",
  port: process.env.CONSUL_PORT || 8500,
});

// inscrit le service dans Consul avec un controle de sante sur /health
async function register(name, port) {
  const address = process.env.SERVICE_ADDRESS || "127.0.0.1";
  const id = name + "-" + os.hostname() + "-" + port;
  await consul.agent.service.register({
    id: id,
    name: name,
    address: address,
    port: Number(port),
    check: {
      http: "http://" + address + ":" + port + "/health",
      interval: "10s",
      timeout: "5s",
      deregistercriticalserviceafter: "1m",
    },
  });
  console.log("[Consul] " + id + " enregistre");

  // a l'arret (Ctrl+C), on se desinscrit de Consul
  const stop = async () => {
    try { await consul.agent.service.deregister(id); } finally { process.exit(0); }
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

module.exports = { register };
