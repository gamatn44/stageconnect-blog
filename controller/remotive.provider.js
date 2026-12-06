// API publique gratuite : https://remotive.com/api/remote-jobs  (offres 100 % remote, surtout tech)
const { stripHtml, getJson } = require('./provider.util');

module.exports = {
  name: 'remotive',
  async search({ keyword, limit = 50 }) {
    const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(keyword)}&limit=${limit}`;
    const json = await getJson(url);
    return (json.jobs || []).map((j) => ({
      externalId: `remotive-${j.id}`,
      titre: j.title,
      description: stripHtml(j.description).slice(0, 4000),
      entrepriseNom: j.company_name,
      ville: j.candidate_required_location || 'Remote',
      competences: (j.tags || []).map((t) => String(t).toLowerCase()),
      urlExterne: j.url,
      sourceName: 'Remotive',
    }));
  },
};
