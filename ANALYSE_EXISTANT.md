# Analyse de l'existant — Jaydee Kanban

## Structure du projet

API REST **Node.js 20 / Express 5** en **TypeScript (ESM)**, connectée à **MongoDB** via **Mongoose**.

```
src/
├── main.ts               # Point d'entrée (bootstrap)
├── server.ts              # Démarrage HTTP + connexion DB + arrêt propre
├── app.ts                 # Fabrique l'app Express (middlewares, routes) — utilisée aussi par les tests
├── config/                # env.ts (validation Zod), db.ts (Mongoose), logger.ts (Pino)
├── models/                # User, Column, OF (Mongoose schemas)
├── routes/                # auth, columns, ofs (agrégées dans index.ts)
├── controllers/           # columns.controller.ts, ofs.controller.ts
└── middlewares/            # auth (JWT), validate (Zod), error (handler global)
tests/                     # Vitest + Supertest + mongodb-memory-server
```

**Dépendances principales** : express, mongoose, jsonwebtoken, bcryptjs, zod (validation), cors, pino
(logs), dotenv. `helmet` et `express-rate-limit` étaient déjà présentes dans `package.json` mais
**non activées** dans le code.

**Variables d'environnement** (validées par `src/config/env.ts` avec Zod, échec au démarrage si absentes) :
`NODE_ENV`, `PORT`, `MONGODB_URI`, `JWT_SECRET` (min. 32 caractères), `JWT_EXPIRES_IN`, `CORS_ORIGIN`.
Aucun fichier `.env` ni `.env.example` n'était fourni.

**Tests existants** : `tests/app.test.ts`, `tests/auth.test.ts`, `tests/ofs.test.ts` étaient déjà écrits
et complets (pattern Vitest + Supertest + MongoDB Memory Server, isolation par test). En revanche,
`tests/columns.test.ts` ne contenait qu'un commentaire indicatif, sans aucun test.

## Risques et anomalies constatés

1. **`npm test` échouait immédiatement** (avant correctif) : `env.ts` valide `MONGODB_URI`/`JWT_SECRET`
   au chargement du module, mais aucune valeur n'était fournie en environnement de test → `process.exit(1)`.
   *Corrigé* : valeurs de test injectées via `vitest.config.ts` (`test.env`), sans toucher à la vraie config.
2. **`npm run build` échouait** : `tsconfig.json` fixe `rootDir: "./src"` mais `include` couvre aussi
   `tests/**/*`, ce qui viole la contrainte TypeScript (TS6059) et bloque toute compilation — donc aussi
   le build de l'image Docker. *Corrigé* : ajout de `tsconfig.build.json` (n'inclut que `src/`).
3. **Middlewares de sécurité non actifs** : `helmet` et `express-rate-limit` étaient installés mais jamais
   importés dans `src/app.ts` → en-têtes HTTP non durcis, aucune limitation de débit sur l'API.
4. **Absence de conteneurisation** : aucun `Dockerfile` ni `docker-compose.yml`.
5. **Aucun dépôt Git initialisé** et aucun `.gitignore` (risque de committer `node_modules`).
6. **Incohérence de nommage mineure** : l'énoncé cite `MONGO_URI`, le code utilise `MONGODB_URI` — à
   garder en tête pour la documentation et le futur pipeline CI/CD.
7. **Toutes les routes `/api/columns` et `/api/ofs` exigent une authentification JWT** (y compris les
   `GET`), ce qui est cohérent avec l'exigence de sécurité de l'énoncé (401 sans token).

## Priorités avant mise en production

1. Fournir un `.env.example` documenté et garder les secrets réels hors du dépôt.
2. Activer `helmet` + `express-rate-limit` (fait) et documenter les limites dans `NOTE_SECURITE.md`.
3. Fiabiliser `npm run build` (fait) — condition préalable au Dockerfile.
4. Compléter les tests d'intégration (`columns.test.ts`, fait) pour couvrir le CRUD critique.
5. Conteneuriser (Dockerfile + docker-compose) et documenter la procédure de déploiement.
6. Mettre en place un pipeline CI/CD minimal (install → test → build → déploiement contrôlé).
