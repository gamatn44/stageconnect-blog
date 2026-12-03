const consulConfig = require("../config/consul.json");

const getConsulBaseUrl = () => {
  const scheme = process.env.CONSUL_SCHEME || "http";
  const host = process.env.CONSUL_HOST || consulConfig.host;
  const port = process.env.CONSUL_PORT || consulConfig.port;
  return `${scheme}://${host}:${port}/v1`;
};

const getServiceDetails = (port, service = {}) => {
  const serviceAddress = process.env.SERVICE_ADDRESS || consulConfig.serviceAddress;
  const serviceName = service.name || process.env.SERVICE_NAME || consulConfig.serviceName;
  const serviceId = service.name
    ? `${service.name}-${port}`
    : process.env.SERVICE_ID || `${serviceName}-${port}`;
  const healthPath = service.health || "/health";

  return {
    ID: serviceId,
    Name: serviceName,
    Address: serviceAddress,
    Port: port,
    Tags: ["express", "api", "stageconnect"],
    Check: {
      HTTP: `http://${serviceAddress}:${port}${healthPath}`,
      Interval: process.env.CONSUL_HEALTH_CHECK_INTERVAL || consulConfig.healthCheckInterval,
      Timeout: "5s"
    }
  };
};

const consulRequest = async (path, options = {}) => {
  const headers = { ...(options.headers || {}) };
  if (process.env.CONSUL_TOKEN) {
    headers["X-Consul-Token"] = process.env.CONSUL_TOKEN;
  }

  const response = await fetch(`${getConsulBaseUrl()}${path}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    throw new Error(`Consul a répondu avec le statut ${response.status}`);
  }
};

const registerService = async (port) => {
  await consulRequest("/agent/service/register", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(getServiceDetails(port))
  });
};

const registerServices = async (port) => {
  for (const service of consulConfig.services) {
    await consulRequest("/agent/service/register", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(getServiceDetails(port, service))
    });
  }
};

const deregisterService = async (port) => {
  const serviceId = process.env.SERVICE_ID || `${process.env.SERVICE_NAME || consulConfig.serviceName}-${port}`;
  await consulRequest(`/agent/service/deregister/${encodeURIComponent(serviceId)}`, {
    method: "PUT"
  });
};

const deregisterServices = async (port) => {
  for (const service of consulConfig.services) {
    const serviceId = `${service.name}-${port}`;
    await consulRequest(`/agent/service/deregister/${encodeURIComponent(serviceId)}`, {
      method: "PUT"
    });
  }
};

module.exports = {
  deregisterService,
  getConsulBaseUrl,
  getServiceDetails,
  registerService,
  registerServices,
  deregisterServices
};
