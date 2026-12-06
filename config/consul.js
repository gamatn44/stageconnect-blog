const Consul = require('consul');
const env = require('./env');

const consul = new Consul({ host: env.consul.host, port: env.consul.port });
const serviceId = `${env.consul.serviceName}-${env.consul.serviceHost}-${env.port}`;

async function registerService() {
  await consul.agent.service.register({
    id: serviceId,
    name: env.consul.serviceName,
    address: env.consul.serviceHost,
    port: env.port,
    check: {
      http: `http://${env.consul.serviceHost}:${env.port}/health`,
      interval: '10s',
      timeout: '5s',
      deregistercriticalserviceafter: '1m',
    },
  });
  console.log('[consul] service enregistré:', serviceId);
}

async function deregisterService() {
  try { await consul.agent.service.deregister(serviceId); } catch (_) { /* ignore */ }
}

module.exports = { registerService, deregisterService };
