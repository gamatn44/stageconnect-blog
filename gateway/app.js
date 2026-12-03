const express = require('express');
const proxyRouter = require('./routes/proxy');
const { registerGateway, deregisterGateway } = require('./config/consul');

const PORT = process.env.PORT || 3000;
const app = express();

app.get('/health', (req, res) => {
  res.json({ status: 'UP' });
});

app.use('/', proxyRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Route inconnue' });
});

app.use((err, req, res, next) => {
  const status = err.message.startsWith('Aucune instance saine de ') ? 503 : 502;
  console.error('[gateway]', err.message);
  res.status(status).json({ error: err.message });
});

const server = app.listen(PORT, async () => {
  console.log(`[gateway] port ${PORT}`);

  try {
    await registerGateway(Number(PORT));
    console.log('[gateway] enregistré dans Consul sous gateway-service');
  } catch (err) {
    console.error('[gateway] impossible de s’enregistrer dans Consul :', err.message);
    server.close(() => {
      process.exitCode = 1;
    });
  }
});

let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  try {
    await deregisterGateway();
    console.log('[gateway] désenregistré de Consul');
  } catch (err) {
    console.error('[gateway] impossible de se désenregistrer de Consul :', err.message);
    process.exitCode = 1;
  } finally {
    server.close();
  }
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
