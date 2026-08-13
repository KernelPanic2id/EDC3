import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import './setup.js';

/**
 * Security smoke tests (Étape 6 — NOTE_SECURITE.md).
 *
 * Verifies that the security middlewares activated in src/app.ts
 * (helmet + protected routes) actually behave as documented:
 * - helmet sets hardened HTTP headers on every response;
 * - protected routes reject unauthenticated requests with 401.
 *
 * Kept as a separate file from columns.test.ts / ofs.test.ts so these
 * cross-cutting checks stay easy to find and don't get lost among the
 * feature-specific CRUD tests.
 */
const app = createApp();

describe('Security: headers & authentication', () => {
  it('sets hardened HTTP headers via helmet', async () => {
    const res = await request(app).get('/health').expect(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-dns-prefetch-control']).toBeDefined();
    // helmet removes the default Express fingerprint header
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('returns 401 on GET /api/columns without a token', async () => {
    await request(app).get('/api/columns').expect(401);
  });

  it('returns 401 on POST /api/columns without a token', async () => {
    await request(app).post('/api/columns').send({ name: 'x' }).expect(401);
  });

  it('returns 401 on GET /api/ofs without a token', async () => {
    await request(app).get('/api/ofs').expect(401);
  });
});
