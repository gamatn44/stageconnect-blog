const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const mongoose = require('mongoose');

const env = require('./config/env');
const swaggerSpec = require('./config/swagger');
const { connectDB } = require('./config/db');
const { initRabbit } = require('./config/rabbit');
const { registerService, deregisterService } = require('./config/consul');
const { startJobs } = require('./config/jobs');

const offreRoutes = require('./routes/offre.routes');
const domaineRoutes = require('./routes/domaine.routes');
const internalRoutes = require('./routes/internal.routes');
const { notFound, errorHandler } = require('./routes/error.middleware');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(morgan('tiny'));

// Contrôle de santé (utilisé par Consul)
app.get('/health', (_req, res) => {
  const ok = mongoose.connection.readyState === 1;
  res.status(ok ? 200 : 503).json({ status: ok ? 'UP' : 'DOWN', db: ok });
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/offres', offreRoutes);
app.use('/api/domaines', domaineRoutes);
app.use('/internal', internalRoutes); // service-à-service uniquement (non routé par la Gateway)

app.use(notFound);
app.use(errorHandler);

async function main() {
  await connectDB();
  initRabbit(); // non bloquant : le service démarre même si RabbitMQ est arrêté
  const server = app.listen(env.port, '0.0.0.0', () => console.log(`[offres-service] port ${env.port}`));
  registerService().catch((e) => console.warn('[consul] enregistrement impossible:', e.message));
  startJobs();

  const stop = async () => { await deregisterService(); server.close(() => process.exit(0)); };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

if (require.main === module) {
  main().catch((e) => { console.error('Démarrage impossible', e); process.exit(1); });
}

module.exports = app;
