const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { initRabbit } = require('./config/rabbit');
const { registerService, deregisterService } = require('./config/consul');
const { startJobs } = require('./jobs');

async function main() {
  await connectDB();
  initRabbit(); // non bloquant : le service démarre même si RabbitMQ est down (événements mis en tampon)
  const server = app.listen(env.port, () => console.log(`[offres-service] port ${env.port}`));
  registerService().catch((e) => console.warn('[consul] enregistrement impossible:', e.message));
  startJobs();

  const stop = async () => { await deregisterService(); server.close(() => process.exit(0)); };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

main().catch((e) => { console.error('Démarrage impossible', e); process.exit(1); });
