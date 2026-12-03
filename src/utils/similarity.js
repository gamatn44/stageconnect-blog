const crypto = require('crypto');

const STOP = new Set([
  'stage', 'stagiaire', 'intern', 'internship', 'pfe', 'pfa', 'the', 'and', 'for', 'with',
  'des', 'les', 'une', 'pour', 'dans', 'sur', 'par', 'aux', 'avec', 'chez', 'est', 'sont',
]);

const normalize = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const tokens = (s) => new Set(normalize(s).split(' ').filter((w) => w.length > 2 && !STOP.has(w)));

function jaccard(a, b) {
  if (!a.size && !b.size) return 1;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter += 1;
  return inter / (a.size + b.size - inter);
}

/** Score 0..1 : 70% titre + 30% description */
function similarity(o1, o2) {
  const t = jaccard(tokens(o1.titre), tokens(o2.titre));
  const d = jaccard(tokens(o1.description), tokens(o2.description));
  return Number((0.7 * t + 0.3 * d).toFixed(3));
}

const entrepriseKey = ({ entrepriseId, entrepriseNom }) =>
  entrepriseId ? String(entrepriseId) : `n:${normalize(entrepriseNom)}`;

function fingerprint({ titre, ville, entrepriseId, entrepriseNom }) {
  const base = [normalize(titre), normalize(ville), entrepriseKey({ entrepriseId, entrepriseNom })].join('|');
  return crypto.createHash('sha1').update(base).digest('hex');
}

module.exports = { normalize, tokens, jaccard, similarity, fingerprint, entrepriseKey };
