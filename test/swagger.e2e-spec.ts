import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

describe('OpenAPI docs (e2e)', () => {
  let app: NestExpressApplication;
  let doc: any;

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
    doc = (await request(app.getHttpServer()).get('/docs-json').expect(200))
      .body;
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves the Swagger UI at /docs', async () => {
    const res = await request(app.getHttpServer()).get('/docs').expect(200);
    expect(res.text).toContain('swagger');
  });

  it('documents POST /analyze from the zod schema', () => {
    const op = doc.paths['/analyze'].post;
    const schema = op.requestBody.content['application/json'].schema;
    expect(schema.properties.code_snippet.type).toBe('string');
    expect(schema.properties.comments).toMatchObject({
      type: 'array',
      minItems: 1,
      maxItems: 500,
    });
    expect(schema.required).toEqual(
      expect.arrayContaining(['code_snippet', 'comments']),
    );
    expect(op.parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Idempotency-Key', in: 'header' }),
      ]),
    );
    expect(Object.keys(op.responses)).toEqual(
      expect.arrayContaining(['201', '400', '409', '422']),
    );
  });

  it('documents GET /analyses/{id} with a uuid param', () => {
    const op = doc.paths['/analyses/{id}'].get;
    const id = op.parameters.find((p: any) => p.name === 'id');
    expect(id.in).toBe('path');
    expect(id.schema.format).toBe('uuid');
    expect(Object.keys(op.responses)).toEqual(
      expect.arrayContaining(['200', '400', '404']),
    );
  });
});
