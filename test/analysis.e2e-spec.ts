import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { getDrizzleToken } from '@nestjs/drizzle';
import { eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type { Database } from '../src/database/database.js';
import { analyses, analysisComments } from '../src/database/schema.js';

describe('Analysis API (e2e)', () => {
  let app: NestExpressApplication;
  let db: Database;
  const created: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>({
        bodyParser: false,
      }),
    );
    await app.init();
    db = app.get(getDrizzleToken());
  });

  afterAll(async () => {
    if (created.length)
      await db.delete(analyses).where(inArray(analyses.id, created));
    await app.close();
  });

  const payload = {
    code_snippet:
      'async function pay(id) { const o = await db.get(id); await charge(o); }',
    comments: [
      'Race condition: two concurrent requests can charge the same order twice.',
      "Missing authorization check — any user can pay for another tenant's order.",
      'Consider renaming `o` to `order`.',
    ],
  };

  it('POST /analyze → 201 grouped result, persisted; GET returns the same', async () => {
    const res = await request(app.getHttpServer())
      .post('/analyze')
      .send(payload)
      .expect(201);
    created.push(res.body.id);

    expect(res.body).toMatchObject({
      code_snippet: payload.code_snippet,
      comments: payload.comments,
      summary: { reliability: 1, security: 1, other: 1 },
    });
    expect(res.body.reliability[0]).toMatchObject({ index: 0 });
    expect(res.body.security[0]).toMatchObject({ index: 1 });
    expect(res.body.other[0]).toEqual({
      index: 2,
      comment: payload.comments[2],
      matched_rules: [],
    });

    const rows = await db
      .select()
      .from(analysisComments)
      .where(eq(analysisComments.analysisId, res.body.id));
    expect(rows.map((r) => r.category).sort()).toEqual([
      'other',
      'reliability',
      'security',
    ]);

    const got = await request(app.getHttpServer())
      .get(`/analyses/${res.body.id}`)
      .expect(200);
    expect(got.body).toEqual(res.body);
  });

  it.each([
    ['missing comments', { code_snippet: 'x' }],
    ['empty comments', { code_snippet: 'x', comments: [] }],
    ['whitespace-only comment', { code_snippet: 'x', comments: ['   '] }],
    ['blank code_snippet', { code_snippet: '  ', comments: ['a'] }],
    ['non-string comment', { code_snippet: 'x', comments: [42] }],
    ['unknown field', { ...payload, extra: true }],
  ])('POST /analyze → 400 for %s', async (_label, body) => {
    const res = await request(app.getHttpServer())
      .post('/analyze')
      .send(body)
      .expect(400);
    expect(res.body.message).toBe('Validation failed');
    expect(Array.isArray(res.body.errors)).toBe(true);
  });

  it('POST /analyze → 400 for malformed JSON', async () => {
    await request(app.getHttpServer())
      .post('/analyze')
      .set('Content-Type', 'application/json')
      .send('{"code_snippet":')
      .expect(400);
  });

  it('GET /analyses/:id → 404 for unknown id', async () => {
    await request(app.getHttpServer())
      .get(`/analyses/${randomUUID()}`)
      .expect(404);
  });

  it('GET /analyses/:id → 400 for a non-uuid id', async () => {
    await request(app.getHttpServer()).get('/analyses/not-a-uuid').expect(400);
  });
});
