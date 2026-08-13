# Guide de déploiement — Jaydee Kanban

## Prérequis techniques

- Node.js 20 (LTS)
- npm 10+
- MongoDB (local, Atlas, ou conteneur Docker)
- Docker + Docker Compose (pour la conteneurisation)
- Git

## Variables d'environnement

Copier `.env.example` vers `.env` et adapter les valeurs :

```bash
cp .env.example .env
```

| Variable | Description | Exemple |
|---|---|---|
| `NODE_ENV` | Environnement d'exécution | `development` / `production` / `test` |
| `PORT` | Port d'écoute HTTP | `3000` |
| `MONGODB_URI` | URI de connexion MongoDB | `mongodb://localhost:27017/visiplus` |
| `JWT_SECRET` | Secret de signature JWT (min. 32 caractères) | générer avec `openssl rand -base64 48` |
| `JWT_EXPIRES_IN` | Durée de validité du token | `7d` |
| `CORS_ORIGIN` | Origine(s) autorisée(s) en CORS | `*` ou `https://mon-domaine.fr` |

## Installation et exécution en local

```bash
npm install
cp .env.example .env        # puis éditer .env (MONGODB_URI, JWT_SECRET...)
npm run dev                  # démarrage en développement (hot reload)
```

L'API est alors disponible sur `http://localhost:3000` (`GET /health` pour vérifier).

### Build de production (sans Docker)

```bash
npm run build                # compile src/ -> dist/
npm start                    # lance node dist/main.js
```

## Exécution avec Docker

### Image seule (MongoDB externe)

```bash
docker build -t jaydee-kanban-api .
docker run --rm -p 3000:3000 \
  -e MONGODB_URI="mongodb://host.docker.internal:27017/visiplus" \
  -e JWT_SECRET="change-me-to-a-random-string-of-at-least-32-characters" \
  jaydee-kanban-api
```

### Stack complète (API + MongoDB) via docker-compose

```bash
export JWT_SECRET="change-me-to-a-random-string-of-at-least-32-characters"
docker compose up --build
```

Cela démarre deux conteneurs :

- `jaydee-kanban-api` (port `3000`), avec un `HEALTHCHECK` sur `/health` ;
- `jaydee-kanban-mongo` (port `27017`), avec un volume persistant `mongo-data`.

Arrêt : `docker compose down` (ajouter `-v` pour supprimer aussi les données Mongo).

## Commandes de test

```bash
npm test                     # exécute toutes les suites Vitest (Supertest + MongoDB Memory Server)
npm run test:coverage        # avec rapport de couverture
```

Aucune base MongoDB réelle n'est requise pour les tests : `mongodb-memory-server` démarre une instance
MongoDB éphémère en mémoire pour chaque exécution. **Le tout premier lancement nécessite un accès
réseau sortant** pour télécharger le binaire MongoDB (mis en cache ensuite localement).

## Procédure de mise à jour simple

```bash
git pull
npm install                  # si les dépendances ont changé
npm run build
npm test
docker compose up --build -d  # rebuild + redéploiement de l'image, sans interrompre Mongo
```

En cas de problème après mise à jour, revenir à l'image précédente :

```bash
docker compose down
git checkout <commit-ou-tag-precedent>
docker compose up --build -d
```
