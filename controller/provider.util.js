const stripHtml = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const INTERN_RE = /\b(stage|stagiaire|intern|internship|trainee|praktikum|werkstudent|pfe|pfa|alternance)\b/i;
const isInternship = (titre) => INTERN_RE.test(titre || '');

async function getJson(url, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json', 'User-Agent': 'StageConnect/1.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status} sur ${url}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

module.exports = { stripHtml, isInternship, getJson };
