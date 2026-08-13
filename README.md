# Jaydee Kanban — API Node.js / Express / MongoDB

Serveur d'API REST pour l'application interne de suivi de production **Jaydee Kanban**
(entreprise Jaydee, fabrication de pièces plastiques par injection). Cette API gère les
colonnes du tableau Kanban et les Ordres de Fabrication (OF) qui y circulent.

Ce dépôt correspond à l'étude de cas *« Mise en production sécurisée de l'application Jaydee
Kanban »* (Bloc 3 — Préparer le déploiement d'une application sécurisée, CDA).

Dépôt Git : [github.com/KernelPanic2id/EDC3](https://github.com/KernelPanic2id/EDC3)

## Contexte et objectifs

L'objectif de ce travail est de préparer la mise en production de l'API existante en assurant
sa **testabilité** (tests d'intégration Vitest/Supertest), sa **sécurité** (authentification
JWT, en-têtes durcis, limitation de débit) et la **reproductibilité** de son déploiement
(Docker, documentation, stratégie CI/CD).

## Structure du projet

```
├── src/
│   ├── main.ts                 # Point d'entrée (bootstrap)
│   ├── server.ts               # Démarrage HTTP + connexion DB + arrêt propre
│   ├── app.ts                  # Fabrique l'app Express (middlewares, routes) — utilisée par les tests
│   ├── config/
│   │   ├── env.ts              # Chargement et validation des variables d'environnement (Zod)
│   │   ├── db.ts               # Connexion base de données (Mongoose)
│   │   └── logger.ts           # Logger (Pino)
│   ├── models/
│   │   ├── OF.ts               # Modèle Ordre de Fabrication
│   │   ├── Column.ts           # Modèle Colonne
│   │   └── User.ts             # Modèle Utilisateur
│   ├── routes/
│   │   ├── index.ts            # Regroupe les routes (OF, Columns, Auth)
│   │   ├── ofs.routes.ts
│   │   ├── columns.routes.ts
│   │   └── auth.routes.ts
│   ├── controllers/
│   │   ├── ofs.controller.ts
│   │   └── columns.controller.ts
│   └── middlewares/
│       ├── auth.middleware.ts     # Vérification JWT (401 si absent/invalide)
│       ├── error.middleware.ts    # Gestion globale des erreurs
│       └── validate.middleware.ts # Validation Zod des payloads
├── tests/                      # Tests d'intégration (Vitest + Supertest + MongoDB Memory Server)
├── Dockerfile                  # Image de production (multi-stage)
├── docker-compose.yml          # Stack API + MongoDB
├── ANALYSE_EXISTANT.md         # Analyse du projet, risques, priorités
├── CI_CD_STRATEGIE.md          # Stratégie CI/CD
├── DEPLOYMENT_GUIDE.md         # Guide de déploiement détaillé
├── NOTE_SECURITE.md            # Risques et mesures de sécurité
├── vitest.config.ts
├── tsconfig.json / tsconfig.build.json
└── package.json
```

## Prérequis

- Node.js 20 (LTS)
- MongoDB (local, Atlas, ou conteneur Docker)
- npm
- Docker + Docker Compose (optionnel, pour la conteneurisation)

## Installation et exécution en local

```bash
npm install
cp .env.example .env      # puis éditer .env (MONGODB_URI, JWT_SECRET...)
npm run dev                # démarrage en développement (hot reload via tsx)
```

Voir **[DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)** pour la procédure complète (local, Docker,
docker-compose, mise à jour).

## Scripts disponibles

- `npm run dev` - Démarre le serveur en développement avec hot reload (tsx watch)
- `npm run build` - Compile TypeScript en JavaScript (`dist/`)
- `npm start` - Démarre le serveur en production (nécessite `npm run build` au préalable)
- `npm test` - Lance les tests d'intégration avec Vitest
- `npm run test:coverage` - Lance les tests avec rapport de couverture

## API Endpoints

Toutes les routes `/api/columns` et `/api/ofs` nécessitent une authentification (`Authorization:
Bearer <token>`) ; sans token valide, l'API répond **401**.

### Authentication

- `POST /api/auth/register` - Créer un compte utilisateur
- `POST /api/auth/login` - Se connecter

### Columns *(authentification requise)*

- `GET /api/columns` - Lister toutes les colonnes
- `GET /api/columns/:id` - Obtenir une colonne
- `POST /api/columns` - Créer une colonne
- `PUT /api/columns/:id` - Mettre à jour une colonne
- `DELETE /api/columns/:id` - Supprimer une colonne

### OFs (Ordres de Fabrication) *(authentification requise)*

- `GET /api/ofs` - Lister tous les OFs (optionnel : `?columnId=xxx`)
- `GET /api/ofs/:id` - Obtenir un OF
- `POST /api/ofs` - Créer un OF
- `PUT /api/ofs/:id` - Mettre à jour un OF
- `PATCH /api/ofs/:id/move` - Déplacer un OF (changement de colonne/position)
- `DELETE /api/ofs/:id` - Supprimer un OF

### Health Check

- `GET /health` - Vérifier l'état du serveur (utilisé par le `HEALTHCHECK` Docker)

## Tests

```bash
npm test
```

Les tests utilisent **Vitest** + **Supertest** + **MongoDB Memory Server** (base MongoDB éphémère
en mémoire, aucune instance MongoDB réelle requise). Suites couvertes : `app` (health check),
`auth` (inscription/connexion), `columns` (CRUD + effet base de données), `ofs` (CRUD + déplacement),
et `_sanity` (en-têtes de sécurité + 401 sur les routes protégées). Voir `tests/README.md`.

## Choix techniques et mesures de sécurité

- **TypeScript + ESM**, Express 5, Mongoose 8, validation des entrées avec **Zod**
  (`validate.middleware.ts`) sur toutes les routes de création/mise à jour.
- **Authentification JWT** (`jsonwebtoken` + `bcryptjs` pour le hash des mots de passe) sur toutes
  les routes `columns` et `ofs`.
- **helmet** activé globalement pour durcir les en-têtes HTTP (suppression de `X-Powered-By`,
  `X-Content-Type-Options: nosniff`, etc.).
- **express-rate-limit** activé sur `/api` (300 req / 15 min / IP) pour limiter l'abus d'API et le
  brute-force, désactivé en environnement de test.
- **Variables d'environnement validées au démarrage** via un schéma Zod (`config/env.ts`) : l'application
  refuse de démarrer si `MONGODB_URI` ou `JWT_SECRET` sont absents/invalides.
- Détails complets des risques identifiés et des limites connues : voir **[NOTE_SECURITE.md](./NOTE_SECURITE.md)**.

## Conteneurisation et CI/CD

- **[Dockerfile](./Dockerfile)** : image de production multi-stage (build TypeScript puis image
  minimale `node:20-alpine`, utilisateur non-root, `HEALTHCHECK` sur `/health`).
- **[docker-compose.yml](./docker-compose.yml)** : stack API + MongoDB avec volume persistant.
- **[CI_CD_STRATEGIE.md](./CI_CD_STRATEGIE.md)** : déclencheurs, étapes du pipeline, gestion des secrets.

## Auteurs et version

- **Auteur** : Raphael Taibi (raphael.taibi@epitech.eu)
- **Version** : 1.0.0
- **Dernière mise à jour** : 14/08/2026
