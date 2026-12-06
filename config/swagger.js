const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
const q = (name, description, type = 'string') => ({ name, in: 'query', description, schema: { type } });
const sec = [{ bearerAuth: [] }];
const body = (schema, example) => ({ required: true, content: { 'application/json': { schema, example } } });
const offreProps = {
  titre: { type: 'string' }, description: { type: 'string' }, domaine: { type: 'string', description: 'Id du domaine (GET /api/domaines)' },
  ville: { type: 'string' }, dureeMois: { type: 'integer', minimum: 1, maximum: 12 },
  typeStage: { type: 'string', enum: ['PFA', 'PFE', 'ETE', 'INITIATION', 'AUTRE'] },
  competences: { type: 'array', items: { type: 'string' } }, dateLimite: { type: 'string', format: 'date' },
};
const offreCreate = body(
  { type: 'object', required: ['titre', 'description', 'domaine', 'ville', 'dureeMois'], properties: offreProps },
  { titre: 'Stage Developpeur Angular', description: "Developpement d'une application web avec Angular et TypeScript", domaine: 'COLLE_ICI_LID_DU_DOMAINE', ville: 'Tunis', dureeMois: 3, typeStage: 'ETE', competences: ['angular', 'typescript'], dateLimite: '2027-06-30' }
);
const offreUpdate = body({ type: 'object', properties: offreProps }, { ville: 'Sfax', dureeMois: 4 });
const domaineProps = { nom: { type: 'string' }, description: { type: 'string' }, motsCles: { type: 'array', items: { type: 'string' } }, actif: { type: 'boolean' } };
const domaineCreate = body({ type: 'object', required: ['nom'], properties: domaineProps }, { nom: 'Cybersecurite', description: 'Securite informatique', motsCles: ['securite', 'reseau'] });
const domaineUpdate = body({ type: 'object', properties: domaineProps }, { description: 'Nouvelle description' });

module.exports = {
  openapi: '3.0.3',
  info: { title: 'StageConnect – Service Offres', version: '1.0.0' },
  servers: [{ url: '/' }],
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths: {
    '/api/offres': {
      get: {
        tags: ['Offres'], summary: 'Recherche / filtre / tri / pagination', security: sec,
        parameters: [
          q('q', 'Recherche plein texte (titre, description, compétences, entreprise)'),
          q('domaine', 'Id du domaine'), q('ville', 'Ville (exacte, insensible à la casse)'),
          q('typeStage', 'PFA,PFE,ETE,INITIATION (séparés par virgule)'),
          q('dureeMin', 'Durée min (mois)', 'integer'), q('dureeMax', 'Durée max (mois)', 'integer'),
          q('competences', 'Compétences (virgules)'), q('statut', 'ouverte | cloturee | all'),
          q('source', 'interne | externe'), q('dateLimiteAvant', 'Date ISO'),
          q('sort', 'ex: -createdAt,titre (createdAt, dateLimite, dureeMois, titre, ville)'),
          q('page', 'Page', 'integer'), q('limit', 'Taille (max 50)', 'integer'),
        ],
        responses: { 200: { description: 'Liste paginée' } },
      },
      post: {
        tags: ['Offres'], summary: 'Publier une offre (entreprise validée). ?force=true ignore les doublons', security: sec,
        parameters: [q('force', 'Publier malgré un doublon', 'boolean')],
        requestBody: offreCreate,
        responses: { 201: { description: 'Créée' }, 409: { description: 'Doublon détecté' } },
      },
    },
    '/api/offres/{id}': {
      get: { tags: ['Offres'], security: sec, parameters: [idParam], responses: { 200: { description: 'OK' } } },
      put: { tags: ['Offres'], security: sec, parameters: [idParam], requestBody: offreUpdate, responses: { 200: { description: 'OK' } } },
      delete: { tags: ['Offres'], security: sec, parameters: [idParam], responses: { 204: { description: 'Supprimée' } } },
    },
    '/api/offres/{id}/cloturer': { patch: { tags: ['Offres'], summary: 'Clôturer manuellement', security: sec, parameters: [idParam], responses: { 200: { description: 'OK' } } } },
    '/api/offres/stats': { get: { tags: ['Statistiques'], summary: 'Statistiques (admin: global, entreprise: ses offres)', security: sec, responses: { 200: { description: 'OK' } } } },
    '/api/offres/doublons': { get: { tags: ['Doublons'], summary: 'Offres marquées doublons potentiels', security: sec, responses: { 200: { description: 'OK' } } } },
    '/api/offres/doublons/scan': { post: { tags: ['Doublons'], summary: 'Scan global + envoi des messages (admin)', security: sec, responses: { 200: { description: 'OK' } } } },
    '/api/offres/cloture/run': { post: { tags: ['Clôture auto'], summary: 'Déclencher la clôture des offres expirées (admin)', security: sec, responses: { 200: { description: 'OK' } } } },
    '/api/offres/externes/preview': { get: { tags: ['Shopping'], summary: 'Aperçu des offres externes d’un domaine', security: sec, parameters: [q('domaine', 'Id domaine'), q('providers', 'remotive,arbeitnow,linkedin'), q('limit', 'max', 'integer'), q('internOnly', 'stages uniquement', 'boolean')], responses: { 200: { description: 'OK' } } } },
    '/api/offres/externes/import': { post: { tags: ['Shopping'], summary: 'Importer les offres externes (admin)', security: sec, parameters: [q('domaine', 'Id domaine'), q('providers', 'remotive,arbeitnow,linkedin')], responses: { 200: { description: 'OK' } } } },
    '/api/domaines': {
      get: { tags: ['Domaines'], security: sec, responses: { 200: { description: 'OK' } } },
      post: { tags: ['Domaines'], summary: 'Créer (admin)', security: sec, requestBody: domaineCreate, responses: { 201: { description: 'Créé' } } },
    },
    '/api/domaines/{id}': {
      get: { tags: ['Domaines'], security: sec, parameters: [idParam], responses: { 200: { description: 'OK' } } },
      put: { tags: ['Domaines'], security: sec, parameters: [idParam], requestBody: domaineUpdate, responses: { 200: { description: 'OK' } } },
      delete: { tags: ['Domaines'], security: sec, parameters: [idParam], responses: { 204: { description: 'Supprimé' } } },
    },
  },
};
