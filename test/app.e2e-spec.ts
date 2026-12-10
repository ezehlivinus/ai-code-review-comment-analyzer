import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

describe('App (e2e)', () => {
  let app: NestExpressApplication;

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
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health/live returns 200 with status ok', async () => {
    const res = await request(app.getHttpServer())
      .get('/health/live')
      .expect(200);

    expect(res.body.status).toBe('ok');
  });

  it('GET unknown route returns a JSON 404', async () => {
    const res = await request(app.getHttpServer())
      .get('/does-not-exist')
      .expect(404)
      .expect('Content-Type', /json/);

    expect(res.body.statusCode).toBe(404);
  });

  it('rejects a JSON body larger than 1mb with 413', async () => {
    const big = JSON.stringify({ comment: 'x'.repeat(1024 * 1024 + 1) });

    await request(app.getHttpServer())
      .post('/health/live')
      .set('Content-Type', 'application/json')
      .send(big)
      .expect(413);
  });

  it('accepts a JSON body under the limit (reaches routing, not 413)', async () => {
    const res = await request(app.getHttpServer())
      .post('/does-not-exist')
      .send({ comment: 'small' });

    expect(res.status).toBe(404);
  });
});
