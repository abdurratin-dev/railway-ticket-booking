import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { buildApp } from '../src/app';

describe('GET /health', () => {
  const app = buildApp();

  it('returns liveness info with 200', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('railway-api');
    expect(typeof res.body.uptimeSeconds).toBe('number');
    expect(Number.isNaN(Date.parse(res.body.timestamp))).toBe(false);
  });

  it('is covered by the security middleware (helmet headers present)', async () => {
    const res = await request(app).get('/health');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('does not expose the x-powered-by header', async () => {
    const res = await request(app).get('/health');

    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});

describe('error envelope', () => {
  const app = buildApp();

  it('returns the structured 404 envelope for unknown routes', async () => {
    const res = await request(app).get('/definitely-missing');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'No route for GET /definitely-missing' },
    });
  });

  it('rejects malformed JSON with 400 VALIDATION_ERROR envelope', async () => {
    const res = await request(app)
      .post('/health')
      .set('Content-Type', 'application/json')
      .send('{ not json');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    // Malformed JSON has no field-level details; the parse error stays server-side.
    expect(res.body.error.details).toBeUndefined();
  });
});
