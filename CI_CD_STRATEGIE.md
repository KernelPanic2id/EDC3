# Stratégie CI/CD — Jaydee Kanban

## Objectifs

- **Automatisation** : supprimer les étapes manuelles (install, test, build, déploiement) pour réduire
  les erreurs humaines et le temps de mise en production.
- **Fiabilité** : garantir qu'aucun code cassé n'atteint la branche principale ou la production
  (tests bloquants avant merge/déploiement).
- **Qualité** : appliquer systématiquement lint, typage TypeScript et couverture de tests minimale.

## Déclencheurs du pipeline

| Événement | Action déclenchée |
|---|---|
| `push` sur une branche `feature/*` | install + lint + tests |
| `pull_request` vers `main` | install + lint + tests + build (gate obligatoire avant merge) |
| `push`/merge sur `main` | install + tests + build + build & push de l'image Docker |
| `release` (tag `vX.Y.Z`) | build image taguée + déploiement en production |

## Étapes principales

1. **Installation** : `npm ci` (installation reproductible depuis `package-lock.json`).
2. **Test** : `npm test` (Vitest + Supertest, MongoDB Memory Server — aucune dépendance externe).
3. **Build** : `npm run build` (compilation TypeScript → `dist/`) puis `docker build`.
4. **Déploiement** : push de l'image vers le registre, puis déploiement (rolling update) sur
   l'environnement cible, avec vérification du `HEALTHCHECK` (`/health`) avant bascule.

## Extrait YAML simplifié (GitHub Actions)

```yaml
name: CI
on: [push, pull_request]
jobs:
  build-and-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npm test
      - run: npm run build
      - run: docker build -t jaydee-kanban-api .
```

## Gestion des secrets et validations avant mise en production

- Les secrets (`JWT_SECRET`, `MONGODB_URI` de production, identifiants de registre Docker) sont stockés
  dans les **secrets chiffrés** de la plateforme CI (jamais en clair dans le dépôt ni dans les logs).
- Aucun secret réel n'est nécessaire pour les tests : ils tournent avec MongoDB Memory Server et un
  `JWT_SECRET` factice défini dans `vitest.config.ts`.
- Le job de déploiement est **conditionné** au succès des jobs précédents (tests + build) et,
  idéalement, à une **approbation manuelle** (environment protection rule) pour la production.
- L'image Docker est **versionnée** (tag = SHA du commit ou tag de release) pour permettre un rollback
  rapide en cas d'anomalie post-déploiement.
