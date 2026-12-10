import { BadRequestException } from '@nestjs/common';
import type { StandardSchemaV1 } from '@standard-schema/spec';
import { z } from 'zod';
import {
  toValidationErrors,
  validationExceptionFactory,
} from './validation-exception.factory.js';

async function issuesFor(
  schema: z.ZodType,
  value: unknown,
): Promise<readonly StandardSchemaV1.Issue[]> {
  const result = await schema['~standard'].validate(value);
  if (!result.issues) throw new Error('expected validation to fail');
  return result.issues;
}

describe('toValidationErrors', () => {
  it('returns an empty array for no issues', () => {
    expect(toValidationErrors([])).toEqual([]);
  });

  describe('hand-built issues', () => {
    it.each<[string, StandardSchemaV1.Issue, string]>([
      ['missing path', { message: 'bad' }, ''],
      ['empty path', { message: 'bad', path: [] }, ''],
      ['string key', { message: 'bad', path: ['comment'] }, 'comment'],
      [
        'nested string keys',
        { message: 'bad', path: ['a', 'b', 'c'] },
        'a.b.c',
      ],
      ['numeric key', { message: 'bad', path: ['items', 2] }, 'items.2'],
      ['symbol key', { message: 'bad', path: [Symbol('s')] }, 'Symbol(s)'],
      [
        'object segments',
        { message: 'bad', path: [{ key: 'items' }, { key: 0 }, 'text'] },
        'items.0.text',
      ],
    ])('maps %s', (_name, issue, expectedPath) => {
      expect(toValidationErrors([issue])).toEqual([
        { path: expectedPath, message: 'bad' },
      ]);
    });

    it('preserves order and maps every issue', () => {
      expect(
        toValidationErrors([
          { message: 'first', path: ['a'] },
          { message: 'second' },
        ]),
      ).toEqual([
        { path: 'a', message: 'first' },
        { path: '', message: 'second' },
      ]);
    });
  });

  describe('issues produced by zod', () => {
    const schema = z.object({
      comment: z.string().min(1),
      meta: z.object({ line: z.number().int() }),
      tags: z.array(z.string()),
    });

    it('prefixes nested object paths', async () => {
      const issues = await issuesFor(schema, {
        comment: 'ok',
        meta: { line: 'x' },
        tags: [],
      });
      const errors = toValidationErrors(issues);
      expect(errors).toHaveLength(1);
      expect(errors[0]?.path).toBe('meta.line');
      expect(errors[0]?.message).toEqual(expect.any(String));
    });

    it('includes array indexes in the path', async () => {
      const issues = await issuesFor(schema, {
        comment: 'ok',
        meta: { line: 1 },
        tags: ['a', 5],
      });
      expect(toValidationErrors(issues).map((e) => e.path)).toEqual(['tags.1']);
    });

    it('reports every failing field', async () => {
      const issues = await issuesFor(schema, {});
      expect(
        toValidationErrors(issues)
          .map((e) => e.path)
          .sort(),
      ).toEqual(['comment', 'meta', 'tags']);
    });

    it('uses an empty path for root-level failures', async () => {
      const issues = await issuesFor(schema, 'not an object');
      expect(toValidationErrors(issues)).toEqual([
        { path: '', message: expect.any(String) },
      ]);
    });
  });
});

describe('validationExceptionFactory', () => {
  it('returns a BadRequestException with the stable body shape', () => {
    const exception = validationExceptionFactory([
      { message: 'Required', path: ['comment'] },
    ]);

    expect(exception).toBeInstanceOf(BadRequestException);
    expect(exception.getStatus()).toBe(400);
    expect(exception.getResponse()).toEqual({
      statusCode: 400,
      error: 'Bad Request',
      message: 'Validation failed',
      errors: [{ path: 'comment', message: 'Required' }],
    });
  });

  it('builds errors from real zod issues', async () => {
    const issues = await issuesFor(z.object({ text: z.string() }), {
      text: 1,
    });
    const body = validationExceptionFactory(issues).getResponse() as {
      errors: { path: string; message: string }[];
    };
    expect(body.errors).toEqual([
      { path: 'text', message: expect.any(String) },
    ]);
  });
});
