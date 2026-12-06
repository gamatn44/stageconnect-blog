/**
 * LinkedIn : PAS de scraping ici.
 *  - LinkedIn n'offre pas d'API publique de recherche d'offres (réservée aux partenaires agréés).
 *  - Le scraping viole ses conditions d'utilisation et est bloqué techniquement (captcha, ban IP).
 *
 * Options légitimes pour brancher LinkedIn plus tard :
 *  1) Un agrégateur tiers avec clé API (ex. RapidAPI "LinkedIn Jobs", Apify, SerpAPI Google Jobs)
 *     -> renseigner LINKEDIN_API_URL + LINKEDIN_API_KEY et adapter le mapping ci-dessous.
 *  2) Le programme partenaire LinkedIn (Talent Solutions).
 */
const { getJson } = require('./provider.util');

module.exports = {
  name: 'linkedin',
  async search({ keyword }) {
    const base = process.env.LINKEDIN_API_URL;
    if (!base) {
      console.warn('[import] provider linkedin non configuré (LINKEDIN_API_URL absent) -> ignoré');
      return [];
    }
    // Exemple générique : adapter à la réponse de l'agrégateur choisi.
    const json = await getJson(`${base}?keywords=${encodeURIComponent(keyword)}&key=${process.env.LINKEDIN_API_KEY || ''}`);
    return (json.jobs || []).map((j) => ({
      externalId: `linkedin-${j.id}`,
      titre: j.title,
      description: j.description || '',
      entrepriseNom: j.company,
      ville: j.location || 'N/A',
      competences: [],
      urlExterne: j.url,
      sourceName: 'LinkedIn',
    }));
  },
};
