import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { getDrizzleToken } from '@nestjs/drizzle';
import { eq, inArray, like } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type { Database } from '../src/database/database.js';
import { analyses, idempotencyKeys } from '../src/database/schema.js';

describe('Idempotency-Key on POST /analyze (e2e)', () => {
  let app: NestExpressApplication;
  let db: Database;
  const marker = `idem-test-${randomUUID()}`;
  const keyPrefix = `test-${randomUUID()}`;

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
    await db.delete(analyses).where(eq(analyses.codeSnippet, marker));
    await db
      .delete(idempotencyKeys)
      .where(like(idempotencyKeys.key, `%${keyPrefix}%`));
    await app.close();
  });

  const body = { code_snippet: marker, comments: ['Possible race condition.'] };
  const post = (payload: object, key?: string) => {
    const req = request(app.getHttpServer()).post('/analyze');
    if (key) req.set('Idempotency-Key', key);
    return req.send(payload);
  };
  const countRows = async (ids: string[]) =>
    (await db.select().from(analyses).where(inArray(analyses.id, ids))).length;

  it('replays the stored response for a repeated key and stores one row', async () => {
    const key = `${keyPrefix}-replay`;
    const first = await post(body, key).expect(201);
    const second = await post(body, key).expect(201);

    expect(second.headers['idempotent-replayed']).toBe('true');
    expect(first.headers['idempotent-replayed']).toBeUndefined();
    expect(second.body).toEqual(first.body);
    expect(await countRows([first.body.id])).toBe(1);
  });

  it('rejects the same key with a different body (422)', async () => {
    const key = `${keyPrefix}-reuse`;
    await post(body, key).expect(201);
    const res = await post({ ...body, comments: ['different'] }, key).expect(
      422,
    );
    expect(JSON.stringify(res.body)).toContain('IDEMPOTENCY_KEY_REUSED');
  });

  it('without a key, each request creates a new analysis', async () => {
    const a = await post(body).expect(201);
    const b = await post(body).expect(201);
    expect(a.body.id).not.toBe(b.body.id);
    expect(await countRows([a.body.id, b.body.id])).toBe(2);
  });
});
