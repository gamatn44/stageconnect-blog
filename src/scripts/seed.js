const mongoose = require('mongoose');
const env = require('../config/env');
const Domaine = require('../models/Domaine');

const DOMAINES = [
  { nom: 'Développement Web', motsCles: ['web developer', 'react', 'node'] },
  { nom: 'Développement Mobile', motsCles: ['mobile developer', 'flutter', 'android'] },
  { nom: 'Data & IA', motsCles: ['data', 'machine learning', 'python'] },
  { nom: 'Cybersécurité', motsCles: ['security', 'cybersecurity'] },
  { nom: 'Cloud & DevOps', motsCles: ['devops', 'cloud', 'kubernetes'] },
  { nom: 'Réseaux & Télécoms', motsCles: ['network', 'telecom'] },
  { nom: 'Marketing Digital', motsCles: ['marketing', 'seo', 'social media'] },
  { nom: 'Finance & Gestion', motsCles: ['finance', 'accounting'] },
];

(async () => {
  await mongoose.connect(env.mongoUri);
  for (const d of DOMAINES) await Domaine.updateOne({ nom: d.nom }, { $setOnInsert: d }, { upsert: true });
  console.log(`${DOMAINES.length} domaines prêts`);
  await mongoose.disconnect();
})();
