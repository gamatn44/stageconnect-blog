const Consul = require('consul');

const consul = new Consul({
  host: process.env.CONSUL_HOST || 'localhost',
  port: process.env.CONSUL_PORT || 8500,
});

const gatewayServiceId = process.env.GATEWAY_SERVICE_ID || 'gateway-service';

async function registerGateway(port) {
  const address = process.env.GATEWAY_HOST || '127.0.0.1';

  await consul.agent.service.register({
    id: gatewayServiceId,
    name: 'gateway-service',
    address,
    port,
    check: {
      http: `http://${address}:${port}/health`,
      interval: '10s',
    },
  });
}

async function deregisterGateway() {
  await consul.agent.service.deregister(gatewayServiceId);
}

async function resolve(serviceName) {
  const nodes = await consul.health.service({
    service: serviceName,
    passing: true,
  });

  if (!nodes.length) {
    throw new Error(`Aucune instance saine de ${serviceName}`);
  }

  const { Node, Service } = nodes[Math.floor(Math.random() * nodes.length)];
  const address = Service.Address || Node.Address;

  if (!address || !Service.Port) {
    throw new Error(`Adresse ou port manquant pour ${serviceName}`);
  }

  return `http://${address}:${Service.Port}`;
}

module.exports = { resolve, registerGateway, deregisterGateway };
