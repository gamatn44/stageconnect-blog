const cron = require('node-cron');
const env = require('../config/env');
const { cloturerExpirees } = require('../services/cloture.service');
const { scanAll } = require('../services/duplicate.service');
const { importAllDomains } = require('../services/import.service');

const safe = (name, fn) => async () => {
  try {
    const r = await fn();
    console.log(`[cron:${name}]`, JSON.stringify(r));
  } catch (e) { console.error(`[cron:${name}] erreur`, e.message); }
};

function startJobs() {
  const cloture = safe('cloture', cloturerExpirees);
  cron.schedule(env.cron.cloture, cloture);
  cloture(); // rattrapage immédiat au démarrage (si le service était arrêté à la date limite)

  cron.schedule(env.cron.doublons, safe('doublons', scanAll));
  if (env.cron.enableImport) cron.schedule(env.cron.import, safe('import', importAllDomains));
  console.log('[cron] tâches planifiées');
}

module.exports = { startJobs };
