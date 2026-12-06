// API publique gratuite : https://www.arbeitnow.com/api/job-board-api  (offres Europe / remote)
const { stripHtml, getJson } = require('./provider.util');

module.exports = {
  name: 'arbeitnow',
  async search({ keyword }) {
    const json = await getJson('https://www.arbeitnow.com/api/job-board-api');
    const kw = keyword.toLowerCase();
    return (json.data || [])
      .filter((j) => `${j.title} ${(j.tags || []).join(' ')}`.toLowerCase().includes(kw)) // l'API n'a pas de recherche
      .map((j) => ({
        externalId: `arbeitnow-${j.slug}`,
        titre: j.title,
        description: stripHtml(j.description).slice(0, 4000),
        entrepriseNom: j.company_name,
        ville: j.location || (j.remote ? 'Remote' : 'N/A'),
        competences: (j.tags || []).map((t) => String(t).toLowerCase()),
        urlExterne: j.url,
        sourceName: 'Arbeitnow',
      }));
  },
};
