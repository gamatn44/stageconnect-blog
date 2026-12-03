const Consul = require('consul');
const os = require('os');

const consul = new Consul({
  host: process.env.CONSUL_HOST || 'localhost',
  port: process.env.CONSUL_PORT || 8500
});

async function register(name, port) {
  const address = process.env.SERVICE_ADDRESS || '127.0.0.1';
  const id = `${name}-${os.hostname()}-${port}`;
  await consul.agent.service.register({
    id, name, address, port: Number(port),
    check: {
      http: `http://${address}:${port}/health`,
      interval: '10s', timeout: '5s',
      deregistercriticalserviceafter: '1m'
    }
  });
  console.log(`[Consul] ${id} enregistré`);
  const stop = async () => {
    await consul.agent.service.deregister(id);
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

async function discover(name) {
  const nodes = await consul.health.service({ service: name, passing: true });
  if (!nodes.length) {
    throw new Error(`Aucune instance saine de ${name}`);
  }
  const index = Math.floor(Math.random() * nodes.length);
  const service = nodes[index].Service;
  const address = service.Address || '127.0.0.1';
  return `http://${address}:${service.Port}`;
}

module.exports = { register, discover };
