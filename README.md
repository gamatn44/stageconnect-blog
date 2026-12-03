# StageConnect – Service Blog

Microservice **Blog** de la plateforme StageConnect. Il permet de publier des articles autour des stages (conseils, retours d'expérience), de les commenter, et propose de la recherche, de la modération, des statistiques, des tendances, des badges d'auteur, de la traduction et un assistant IA (reformulation et questions-réponses).

Auteur : Mohamed Amine Allouche

Stack : Node.js, Express 4, MongoDB (Mongoose), API MyMemory (traduction), API Gemini (IA), Gravatar.

## Architecture

Même structure que le projet de référence du module (config / controller / models / routes / views / public).

```
app.js                      Point d'entrée : connexion MongoDB, routes, Swagger, enregistrement Consul (port 3002)
config/
  dbconnection.json         URL MongoDB (base blogdb)
  consul.js                 Enregistrement du service dans Consul (blog-service)
  openapi.json              Documentation Swagger (servie sur /api-docs)
models/
  blog.js                   Blog (titre, contenu, auteur, email, catégorie, image, likes)
  commentaire.js            Commentaire, relié à un blog (ObjectId)
  question.js               Question posée sous un blog + réponse de l'IA
controller/
  BlogController.js         CRUD, like, recherche/filtres/tri
  CommentaireController.js  CRUD, commentaires d'un blog
  StatsController.js        Statistiques globales (agrégations MongoDB)
  TendancesController.js    Blogs, catégories et mots en tendance
  AuteurController.js       Profils d'auteurs, badges, avatar Gravatar
  TraductionController.js   Traduction des blogs et commentaires (API MyMemory)
  IaController.js           Reformulation et questions-réponses (API Gemini)
  ModerationController.js   Middleware de modération (mots interdits)
routes/                     Routes -> controllers (dont health.js pour Consul)
views/, public/             Fichiers générés par express-generator
seed.js                     Remplit la base avec des données de démonstration
postman/                    Collection Postman
```

Flux d'une requête : `route -> (modération) -> controller -> model -> MongoDB`.

Les auteurs sont identifiés par leur **email** (enregistré en minuscules), en attendant l'intégration avec le service User.

## Installation

Prérequis : Node.js 18+, MongoDB en local sur `mongodb://127.0.0.1:27017` et Consul (`consul agent -dev`).

```bash
npm install
cp .env.example .env        # puis remplir .env (voir ci-dessous)
node seed.js                # données de démonstration (vide la base du blog avant)
npm run dev                 # ou npm start
```

Le serveur écoute sur le port `PORT` (3002 par défaut).

## Variables `.env`

Le fichier `.env` est ignoré par git ; `.env.example` sert de modèle.

| Variable | Rôle |
|---|---|
| `GEMINI_API_KEY` | Clé API Gemini (Google AI Studio). Nécessaire seulement pour `/ia/...`. À garder secrète. |
| `GEMINI_MODEL` | Modèle Gemini utilisé (ex. `gemini-3.8-flash`). |
| `PORT` | Port du service (défaut `3002`). |

## Routes

### Blogs (`/blog`)

| Méthode | Route | Description |
|---|---|---|
| POST | `/blog/addblog` | Créer un blog (`titre`, `contenu`, `auteur`, `email`, `categorie`, `image`). Modéré. |
| GET | `/blog/showallblog` | Tous les blogs, du plus récent au plus ancien. |
| GET | `/blog/showblog/:id` | Détail d'un blog. |
| PUT | `/blog/updateblog/:id` | Modifier un blog. Modéré. |
| DELETE | `/blog/deleteblog/:id` | Supprimer un blog, ses commentaires et ses questions (cascade). |
| PUT | `/blog/likeblog/:id` | Ajouter un like (`$inc` atomique). |
| GET | `/blog/search` | Recherche : `q` (titre/contenu), `categorie`, `auteur`, `minLikes`, `depuis` (jours), `tri` (`recent`, `ancien`, `populaire`). |
| GET | `/blog/traduire/:id?langue=en` | Traduire un blog (`fr`, `en`, `ar`, `es`, `de`, `it`). |

### Commentaires (`/commentaire`)

| Méthode | Route | Description |
|---|---|---|
| POST | `/commentaire/addcommentaire` | Ajouter un commentaire (`contenu`, `auteur`, `email`, `blog`). Vérifie que le blog existe. Modéré. |
| GET | `/commentaire/showallcommentaire` | Tous les commentaires (avec le titre du blog). |
| GET | `/commentaire/showcommentaire/:id` | Détail d'un commentaire. |
| GET | `/commentaire/byblog/:idblog` | Commentaires d'un blog. |
| PUT | `/commentaire/updatecommentaire/:id` | Modifier un commentaire. Modéré. |
| DELETE | `/commentaire/deletecommentaire/:id` | Supprimer un commentaire. |
| GET | `/commentaire/traduire/:id?langue=en` | Traduire un commentaire. |

### Statistiques et tendances

| Méthode | Route | Description |
|---|---|---|
| GET | `/stats` | Totaux, moyennes, répartition par catégorie, top blogs (likes, commentaires), top auteurs, activité sur 7 jours. |
| GET | `/tendances/blogs?jours=7` | Blogs en tendance (score = popularité récente / âge). |
| GET | `/tendances/categories?jours=7` | Catégories les plus actives. |
| GET | `/tendances/mots?jours=7` | Mots les plus utilisés récemment. |

### Auteurs (`/auteurs`)

| Méthode | Route | Description |
|---|---|---|
| GET | `/auteurs` | Tous les auteurs avec avatar Gravatar, statistiques et badges, classés par nombre de badges. |
| GET | `/auteurs/:email` | Profil complet : statistiques, badges gagnés, badges à débloquer, blogs. |

### Intelligence artificielle (`/ia`)

| Méthode | Route | Description |
|---|---|---|
| POST | `/ia/reformuler` | Reformuler un texte (`texte`, `style` = `professionnel`, `simple`, `court`, `corriger`). |
| POST | `/ia/question/:idblog` | Poser une question sous un blog (`question`, `auteur`, `email`) : l'IA répond à partir de l'article et des commentaires. Modéré. |
| GET | `/ia/questions/:idblog` | Questions-réponses d'un blog. |

## Métiers implémentés

- **CRUD Blog et Commentaire** : validation Mongoose, relation par `ObjectId` + `populate`, vérification de l'existence du blog, suppression en cascade, codes HTTP 200 / 201 / 400 / 404.
- **Recherche, filtres et tri** dans une seule route, avec échappement des caractères spéciaux.
- **Modération** : middleware qui normalise le texte (minuscules, accents, ponctuation) et refuse les mots interdits (400).
- **Statistiques** : pipelines d'agrégation (`$group`, `$lookup`, `$match`, `$project`) lancés en parallèle (`Promise.all`).
- **Tendances** : score `(likes + 3 × commentaires récents) / (âge en jours + 2)^1.5` et mots les plus fréquents (hors mots vides).
- **Badges d'auteur** (8 badges, calculés à la volée) et **avatar Gravatar** (hash MD5 de l'email, `identicon` par défaut).
- **Traduction** via l'API MyMemory, avec découpage des textes en morceaux de moins de 450 octets.
- **Reformulation et questions-réponses par IA** (Gemini) : le contexte (article + 10 derniers commentaires) est injecté dans le prompt ; nouvelles tentatives automatiques en cas de surcharge (429/503).

## Tests Postman

Collection : [postman/Blog.postman_collection.json](postman/Blog.postman_collection.json).

1. Lancer `node seed.js` puis `npm run dev`.
2. Importer la collection dans Postman.
3. Récupérer les ids avec **Afficher tous les blogs** et **afficher tous les commentaires**, puis les coller dans les requêtes qui en demandent un.
