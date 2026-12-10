import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { ClassifierService } from '../src/analysis/classifier/classifier.service.js';
import { loadRules } from '../src/rules/rules.loader.js';

describe('Classifier (integration, real rules file)', () => {
  let app: INestApplication;
  let classifier: ClassifierService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    classifier = app.get(ClassifierService);
  });

  afterAll(async () => {
    await app.close();
  });

  it.each([
    [
      'There is a race condition when two requests update the balance concurrently.',
      'reliability',
    ],
    [
      'This handler is not idempotent; a retried webhook will double charge the customer.',
      'reliability',
    ],
    [
      'Consider using a distributed lock (e.g. Redis) so only one worker processes the job.',
      'reliability',
    ],
    ['Add exponential backoff with jitter to the retry loop.', 'reliability'],
    [
      'Wrap both inserts in a transaction to avoid a partial failure leaving inconsistent state.',
      'reliability',
    ],
    [
      "Missing authorization check: any logged-in user can delete another user's invoice (IDOR).",
      'security',
    ],
    [
      'The query does not filter by tenant_id, so data from other tenants can leak.',
      'security',
    ],
    [
      'Use role-based access control (RBAC) instead of checking the username.',
      'security',
    ],
    ['Passwords are stored in plaintext; hash them with bcrypt.', 'security'],
    [
      'Building SQL via string concatenation with user input enables SQL injection.',
      'security',
    ],
    ['The API key is hardcoded; move it to a secret manager.', 'security'],
    ['Rename this variable to something more descriptive.', 'other'],
    ['This code block could be extracted into a helper function.', 'other'],
    ['Add a unit test for the empty list case.', 'other'],
  ])('%s → %s', (comment, expected) => {
    const [result] = classifier.classify([comment]);
    expect(result.category).toBe(expected);
  });

  it('matches whole words only ("block" is not "lock")', () => {
    const [r] = classifier.classify(['Move this block below the return.']);
    expect(r.category).toBe('other');
    expect(r.matchedRules).toEqual([]);
  });

  it('treats hyphens and spaces alike ("race-condition")', () => {
    const [r] = classifier.classify(['Possible race-condition here.']);
    expect(r.matchedRules).toContain('race-condition');
  });

  it('security wins a tie with reliability', () => {
    // locking (3) vs access-control (3)
    const [r] = classifier.classify([
      'The lock is acquired before the authorization check.',
    ]);
    expect(r.category).toBe('security');
    expect(r.matchedRules).toEqual(
      expect.arrayContaining(['locking', 'access-control']),
    );
  });

  it('groups results with summary and original indexes', () => {
    const result = classifier.group(
      classifier.classify(['race condition', 'sql injection', 'nit: typo']),
    );
    expect(result.summary).toEqual({ reliability: 1, security: 1, other: 1 });
    expect(result.security[0]).toEqual({
      index: 1,
      comment: 'sql injection',
      matched_rules: ['injection'],
    });
    expect(result.other[0].index).toBe(2);
  });
});

describe('Rules file validation (loader used at boot)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rules-'));
  const load = (content: string) => {
    const file = join(dir, `${Math.random()}.yaml`);
    writeFileSync(file, content);
    return () => loadRules(file);
  };

  it('fails on invalid YAML', () => {
    expect(load('version: [1')).toThrow(/Cannot read rules file/);
  });

  it('fails on an invalid regex', () => {
    expect(
      load(
        'version: 1\ncategories:\n  reliability:\n    - id: a\n      patterns: ["(unclosed"]\n  security:\n    - id: b\n      keywords: [x]\n',
      ),
    ).toThrow(/invalid regular expression/);
  });

  it('fails on duplicate rule ids', () => {
    expect(
      load(
        'version: 1\ncategories:\n  reliability:\n    - id: a\n      keywords: [x]\n  security:\n    - id: a\n      keywords: [y]\n',
      ),
    ).toThrow(/duplicate rule id/);
  });
});
