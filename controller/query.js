const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const csv = (v) => String(v).split(',').map((s) => s.trim()).filter(Boolean);

const SORTABLE = ['createdAt', 'dateLimite', 'dureeMois', 'titre', 'ville'];

function buildFilter(q = {}) {
  const f = {};
  const statut = q.statut || 'ouverte';
  if (statut !== 'all') f.statut = statut;
  if (q.domaine) f.domaine = q.domaine;
  if (q.ville) f.ville = new RegExp(`^${esc(q.ville)}$`, 'i');
  if (q.typeStage) f.typeStage = { $in: csv(q.typeStage).map((s) => s.toUpperCase()) };
  if (q.dureeMin || q.dureeMax) {
    f.dureeMois = {};
    if (q.dureeMin) f.dureeMois.$gte = Number(q.dureeMin);
    if (q.dureeMax) f.dureeMois.$lte = Number(q.dureeMax);
  }
  if (q.competences) f.competences = { $in: csv(q.competences).map((s) => s.toLowerCase()) };
  if (q.entrepriseId) f.entrepriseId = q.entrepriseId;
  if (q.source) f.source = q.source;
  if (q.dateLimiteAvant) f.dateLimite = { $lte: new Date(q.dateLimiteAvant) };
  if (q.q) f.$text = { $search: q.q };
  return f;
}

/** sort=-createdAt,titre (liste blanche). Défaut : pertinence si q, sinon plus récent. */
function buildSort(q = {}) {
  if (q.sort) {
    const s = {};
    csv(q.sort).forEach((p) => {
      const dir = p.startsWith('-') ? -1 : 1;
      const field = p.replace(/^[-+]/, '');
      if (SORTABLE.includes(field)) s[field] = dir;
    });
    if (Object.keys(s).length) return s;
  }
  return q.q ? { score: { $meta: 'textScore' } } : { createdAt: -1 };
}

function buildPagination(q = {}) {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(q.limit, 10) || 10));
  return { page, limit, skip: (page - 1) * limit };
}

module.exports = { buildFilter, buildSort, buildPagination, csv, esc };
