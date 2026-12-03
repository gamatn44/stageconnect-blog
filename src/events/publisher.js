const { publishRaw } = require('../config/rabbit');

/** Noms d'événements (à valider avec l'équipe) */
const EVENTS = {
  OFFRE_CREEE: 'offre.creee',
  OFFRE_MODIFIEE: 'offre.modifiee',
  OFFRE_CLOTUREE: 'offre.cloturee',
  OFFRE_SUPPRIMEE: 'offre.supprimee',
  DOUBLON_DETECTE: 'offre.doublon.detectee',
};

const offreSummary = (o) => ({
  id: String(o._id),
  titre: o.titre,
  domaine: String(o.domaine?._id || o.domaine),
  ville: o.ville,
  competences: o.competences,
  typeStage: o.typeStage,
  entrepriseId: o.entrepriseId,
  statut: o.statut,
  dateLimite: o.dateLimite,
});

const publish = (key, data) => publishRaw(key, data);

module.exports = { EVENTS, publish, offreSummary };
