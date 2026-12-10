import { randomUUID } from 'node:crypto';
import { getDrizzleToken } from '@nestjs/drizzle';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { asc, eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import {
  AnalysisRepository,
  type CreateAnalysisInput,
} from '../src/analysis/analysis.repository.js';
import type { ClassifiedComment } from '../src/analysis/analysis.types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type { Database } from '../src/database/database.js';
import { analyses, analysisComments } from '../src/database/schema.js';

const marker = () => `db-e2e-${randomUUID()}`;

function buildInput(codeSnippet: string): CreateAnalysisInput {
  const comments = [
    'Possible null pointer dereference when the user is missing.',
    'SQL injection risk: query is built from unsanitized input.',
    'Consider renaming this variable for clarity.',
  ];
  const classified: ClassifiedComment[] = [
    {
      index: 0,
      comment: comments[0],
      category: 'reliability',
      matchedRules: ['null-deref'],
    },
    {
      index: 1,
      comment: comments[1],
      category: 'security',
      matchedRules: ['sql-injection', 'unsanitized-input'],
    },
    {
      index: 2,
      comment: comments[2],
      category: 'other',
      matchedRules: [],
    },
  ];
  return {
    codeSnippet,
    comments,
    classified,
    result: {
      summary: { reliability: 1, security: 1, other: 1 },
      reliability: [
        { index: 0, comment: comments[0], matched_rules: ['null-deref'] },
      ],
      security: [
        {
          index: 1,
          comment: comments[1],
          matched_rules: ['sql-injection', 'unsanitized-input'],
        },
      ],
      other: [{ index: 2, comment: comments[2], matched_rules: [] }],
    },
  };
}

describe('Database layer (e2e)', () => {
  let app: NestExpressApplication;
  let repository: AnalysisRepository;
  let db: Database;
  const createdIds: string[] = [];
  const markers: string[] = [];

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
    repository = app.get(AnalysisRepository);
    db = app.get<Database>(getDrizzleToken());
  });

  afterAll(async () => {
    if (db) {
      // Comment rows go with their analyses via ON DELETE CASCADE.
      if (createdIds.length > 0) {
        await db.delete(analyses).where(inArray(analyses.id, createdIds));
      }
      for (const m of markers) {
        await db.delete(analyses).where(eq(analyses.codeSnippet, m));
      }
    }
    await app?.close();
  });

  async function createTracked(input: CreateAnalysisInput) {
    markers.push(input.codeSnippet);
    const row = await repository.create(input);
    createdIds.push(row.id);
    return row;
  }

  it('create then findById round-trips the analysis and its comment rows', async () => {
    const input = buildInput(marker());

    const created = await createTracked(input);
    const found = await repository.findById(created.id);

    expect(found).not.toBeNull();
    expect(found!.id).toBe(created.id);
    expect(found!.codeSnippet).toBe(input.codeSnippet);
    expect(found!.comments).toEqual(input.comments);
    expect(found!.result).toEqual(input.result);
    expect(found!.createdAt).toBeInstanceOf(Date);
    expect(Number.isNaN(found!.createdAt.getTime())).toBe(false);

    const rows = await db
      .select()
      .from(analysisComments)
      .where(eq(analysisComments.analysisId, created.id))
      .orderBy(asc(analysisComments.position));

    expect(rows).toHaveLength(input.classified.length);
    rows.forEach((row, i) => {
      expect(row.position).toBe(input.classified[i].index);
      expect(row.text).toBe(input.classified[i].comment);
      expect(row.category).toBe(input.classified[i].category);
      expect(row.matchedRules).toEqual(input.classified[i].matchedRules);
    });
  });

  it('create with no classified comments stores the analysis and no comment rows', async () => {
    const input: CreateAnalysisInput = {
      codeSnippet: marker(),
      comments: [],
      classified: [],
      result: {
        summary: { reliability: 0, security: 0, other: 0 },
        reliability: [],
        security: [],
        other: [],
      },
    };

    const created = await createTracked(input);
    const found = await repository.findById(created.id);

    expect(found).not.toBeNull();
    expect(found!.comments).toEqual([]);
    expect(found!.result).toEqual(input.result);

    const rows = await db
      .select()
      .from(analysisComments)
      .where(eq(analysisComments.analysisId, created.id));
    expect(rows).toHaveLength(0);
  });

  it('rolls back the analysis row when inserting comment rows fails', async () => {
    const input = buildInput(marker());
    markers.push(input.codeSnippet);
    // Two items share position 1: violates the unique (analysis_id, position).
    input.classified = [
      input.classified[0],
      input.classified[1],
      { ...input.classified[2], index: 1 },
    ];

    await expect(repository.create(input)).rejects.toThrow();

    const leftovers = await db
      .select({ id: analyses.id })
      .from(analyses)
      .where(eq(analyses.codeSnippet, input.codeSnippet));
    expect(leftovers).toHaveLength(0);
  });

  it('findById returns null for an unknown id', async () => {
    await expect(repository.findById(randomUUID())).resolves.toBeNull();
  });

  it('deleting an analysis cascades to its comment rows', async () => {
    const created = await createTracked(buildInput(marker()));

    const before = await db
      .select({ id: analysisComments.id })
      .from(analysisComments)
      .where(eq(analysisComments.analysisId, created.id));
    expect(before.length).toBeGreaterThan(0);

    await db.delete(analyses).where(eq(analyses.id, created.id));

    const after = await db
      .select({ id: analysisComments.id })
      .from(analysisComments)
      .where(eq(analysisComments.analysisId, created.id));
    expect(after).toHaveLength(0);
    await expect(repository.findById(created.id)).resolves.toBeNull();
  });

  it('GET /health/ready reports the database as up', async () => {
    const res = await request(app.getHttpServer())
      .get('/health/ready')
      .expect(200);

    expect(res.body.status).toBe('ok');
    expect(res.body.info.database.status).toBe('up');
  });
});
