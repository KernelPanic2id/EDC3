# Note de sécurité — Jaydee Kanban

## Risques techniques identifiés

1. **Accès non autorisé aux données de production** (colonnes / OF) : sans contrôle d'authentification,
   n'importe quel client pourrait lire, créer, modifier ou supprimer des données de suivi de production
   via l'API. Impact : intégrité et confidentialité des données de fabrication.
2. **Abus d'API / déni de service applicatif** : une API sans limitation de débit peut être saturée par
   un client (volontairement ou par un bug côté consommateur), ou servir de vecteur de brute-force sur
   `POST /api/auth/login`. Impact : disponibilité du service.

(Risque secondaire déjà mitigé dans le code existant : absence de validation des entrées → géré par les
schémas Zod sur toutes les routes de création/mise à jour, via `validate.middleware.ts`.)

## Mesures mises en œuvre

### 1. `helmet` — en-têtes HTTP durcis

Activé globalement dans `src/app.ts` (`app.use(helmet())`), avant tout autre middleware. Il applique les
protections par défaut de helmet : `X-Content-Type-Options: nosniff`, suppression de `X-Powered-By`,
`X-DNS-Prefetch-Control`, `Strict-Transport-Security`, politique de referrer restrictive, etc. Vérifié
manuellement : une requête `GET /health` renvoie bien `x-content-type-options: nosniff` et n'expose plus
`x-powered-by`.

### 2. `express-rate-limit` — limitation du débit

Activé sur le préfixe `/api` (300 requêtes / 15 min / IP), désactivé automatiquement en environnement de
test pour ne pas interférer avec les suites Vitest. Réduit l'exposition aux abus d'API et au brute-force
sur l'authentification.

### 3. Authentification JWT sur les routes sensibles

`src/middlewares/auth.middleware.ts` (préexistant) est appliqué à toutes les routes `/api/columns` et
`/api/ofs`. Vérifié : `GET /api/columns`, `POST /api/columns` et `GET /api/ofs` renvoient bien **401**
(`{"error":"No token provided"}`) sans en-tête `Authorization`. Des tests automatisés le couvrent dans
`tests/_sanity.test.ts` et dans chaque suite (`columns.test.ts`, `ofs.test.ts`, `auth.test.ts`).

## Limites connues

- Le rate limiting est actuellement **en mémoire, par instance** : dans un déploiement multi-instances
  (plusieurs conteneurs derrière un load balancer), chaque instance a son propre compteur. Pour une
  limite globale fiable, prévoir un store partagé (ex. Redis) avant mise à l'échelle horizontale.
- `helmet()` est utilisé avec sa configuration par défaut ; aucune Content-Security-Policy applicative
  fine n'a été définie (l'API ne sert pas de HTML, le risque XSS direct est donc faible).
- Aucun mécanisme de **rotation ou révocation de JWT** n'est en place (pas de blacklist ni de refresh
  token) : un token compromis reste valide jusqu'à son expiration (`JWT_EXPIRES_IN`).
- Le mot de passe est hashé avec bcrypt (`bcryptjs`, coût 10) — correct, mais aucune politique de
  complexité au-delà de la longueur minimale (6 caractères) n'est imposée côté validation Zod.
