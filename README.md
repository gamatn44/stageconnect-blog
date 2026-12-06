# StageConnect – Service Offres (port 3002 · `offres_db`)

CRUD des **offres** et des **domaines**, recherche / filtres / tri / pagination, statistiques,
**clôture automatique**, **détection de doublons**, **shopping d'offres externes**.

## Démarrage
```bash
cp .env.example .env     # JWT_SECRET = même valeur que le service Auth
npm install
npm run seed             # domaines par défaut
npm start                 # http://localhost:3002/api-docs  (npm run dev avec nodemon)
npm test
```

## Architecture
```
offres-service/
├── app.js          point d'entrée : Express, routes, démarrage, enregistrement Consul
├── config/         env, db (MongoDB), rabbit + publisher (événements), consul,
│                   swagger (documentation), jobs (crons), seed (domaines par défaut)
├── controller/     controllers HTTP + logique métier (offre, domaine, stats, duplicate,
│                   cloture, import), providers externes (remotive, arbeitnow, linkedin),
│                   utilitaires (similarity, query, ApiError)
├── models/         Offre, Domaine (Mongoose) + validateurs Joi
├── routes/         offre, domaine, internal + middlewares (auth JWT/RBAC, validate, error)
├── package.json  package-lock.json  Dockerfile  .dockerignore
```

## Endpoints (tous derrière la Gateway : `/api/offres/**`, `/api/domaines/**`)
| Méthode | Route | Rôles | |
|---|---|---|---|
| GET | `/api/offres` | tous | recherche `q`, filtres, `sort`, `page`, `limit` |
| POST | `/api/offres[?force=true]` | entreprise validée, admin | 409 si doublon |
| GET/PUT/DELETE | `/api/offres/:id` | tous / propriétaire / propriétaire | |
| PATCH | `/api/offres/:id/cloturer` | propriétaire, admin | |
| GET | `/api/offres/stats` | admin (global), entreprise (ses offres) | |
| GET | `/api/offres/doublons` · POST `/doublons/scan` | admin/entreprise · admin | |
| POST | `/api/offres/cloture/run` | admin | déclenche la clôture auto (démo) |
| GET | `/api/offres/externes/preview?domaine=ID` | admin, entreprise, étudiant | aperçu, rien n'est enregistré |
| POST | `/api/offres/externes/import?domaine=ID` | admin | enregistre (dédoublonné) |
| CRUD | `/api/domaines` | lecture : tous · écriture : admin | |
| GET | `/internal/offres/:id/verification` | **interne** | 200 ouverte / 409 clôturée / 404 |

Exemple : `GET /api/offres?q=node&ville=Tunis&typeStage=PFE,PFA&dureeMin=2&dureeMax=6&sort=-dateLimite&page=1&limit=10`

## Événements publiés (routing keys)
`offre.creee` · `offre.modifiee` · `offre.cloturee` (raison: manuelle | date_limite) · `offre.supprimee` · `offre.doublon.detectee`
Enveloppe : `{ event, at, data }`.

## À coordonner avec l'équipe
1. **Auth** : le JWT doit contenir `id`, `role` (`etudiant|entreprise|encadrant|admin`), `valide` (bool, entreprise validée), idéalement `email` et `nom`.
   Sinon mettre `REQUIRE_COMPANY_VALIDATION=false` en dev.
2. **Gateway** : router `/api/offres` et `/api/domaines` vers `offres-service` ; **ne pas** exposer `/internal`.
3. **Candidatures** : appeler `GET http://offres-service:3002/internal/offres/:id/verification` (adresse trouvée via Consul).
4. **Notifications** : consommer `offre.doublon.detectee` (e-mail à l'entreprise) et `offre.cloturee`. **Matching** : `offre.creee`.

## docker-compose (extrait)
```yaml
  offres-service:
    build: ./offres-service
    env_file: ./offres-service/.env
    environment: { SERVICE_HOST: offres-service }
    depends_on: [mongo, rabbitmq, consul]
    networks: [stage-net]
    restart: unless-stopped
```
