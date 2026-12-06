require('dotenv').config();

module.exports = {
  port: Number(process.env.PORT) || 3002,
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/offres_db',
  jwtSecret: process.env.JWT_SECRET || 'dev_secret',
  rabbitUrl: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
  consul: {
    host: process.env.CONSUL_HOST || 'localhost',
    port: Number(process.env.CONSUL_PORT) || 8500,
    serviceName: 'offres-service',
    serviceHost: process.env.SERVICE_HOST || 'localhost',
  },
  requireCompanyValidation: process.env.REQUIRE_COMPANY_VALIDATION !== 'false',
  duplicateThreshold: Number(process.env.DUPLICATE_THRESHOLD) || 0.8,
  importTtlDays: Number(process.env.IMPORT_TTL_DAYS) || 30,
  cron: {
    cloture: process.env.CRON_CLOTURE || '0 * * * *',
    doublons: process.env.CRON_DOUBLONS || '0 2 * * *',
    import: process.env.CRON_IMPORT || '0 3 * * 1',
    enableImport: process.env.ENABLE_IMPORT_CRON === 'true',
  },
};
