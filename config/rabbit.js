const amqp = require('amqplib');
const env = require('./env');

const EXCHANGE = 'stageconnect.events';
let channel = null;
let connecting = false;
const buffer = []; // événements en attente si RabbitMQ est indisponible (max 1000)

function flush() {
  while (channel && buffer.length) {
    const { key, payload } = buffer.shift();
    channel.publish(EXCHANGE, key, payload, { persistent: true, contentType: 'application/json' });
  }
}

async function initRabbit() {
  if (connecting) return;
  connecting = true;
  try {
    const conn = await amqp.connect(env.rabbitUrl);
    channel = await conn.createChannel();
    await channel.assertExchange(EXCHANGE, 'topic', { durable: true });
    console.log('[rabbit] connecté');
    conn.on('close', () => {
      channel = null; connecting = false;
      console.warn('[rabbit] connexion perdue, nouvelle tentative dans 5s');
      setTimeout(initRabbit, 5000);
    });
    conn.on('error', (e) => console.error('[rabbit] erreur', e.message));
    flush();
  } catch (e) {
    channel = null; connecting = false;
    console.warn('[rabbit] indisponible, nouvelle tentative dans 5s:', e.message);
    setTimeout(initRabbit, 5000);
  }
}

function publishRaw(key, data) {
  const payload = Buffer.from(JSON.stringify({ event: key, at: new Date().toISOString(), data }));
  if (channel) {
    channel.publish(EXCHANGE, key, payload, { persistent: true, contentType: 'application/json' });
  } else if (buffer.length < 1000) {
    buffer.push({ key, payload });
  }
}

module.exports = { initRabbit, publishRaw, EXCHANGE };
