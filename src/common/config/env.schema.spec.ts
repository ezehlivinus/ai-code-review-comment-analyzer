import { envSchema } from './env.schema.js';

const validUrl = 'postgres://analyzer:analyzer@localhost:5433/analyzer';

describe('envSchema', () => {
  describe('defaults', () => {
    it('applies defaults when only DATABASE_URL is provided', () => {
      expect(envSchema.parse({ DATABASE_URL: validUrl })).toEqual({
        NODE_ENV: 'development',
        PORT: 3000,
        DATABASE_URL: validUrl,
        SHUTDOWN_TIMEOUT_MS: 1000,
      });
    });
  });

  describe('NODE_ENV', () => {
    it.each(['development', 'test', 'production'])('accepts %s', (value) => {
      const result = envSchema.parse({
        DATABASE_URL: validUrl,
        NODE_ENV: value,
      });
      expect(result.NODE_ENV).toBe(value);
    });

    it.each(['staging', '', 'PRODUCTION'])('rejects %j', (value) => {
      const result = envSchema.safeParse({
        DATABASE_URL: validUrl,
        NODE_ENV: value,
      });
      expect(result.success).toBe(false);
    });
  });

  describe('PORT', () => {
    it.each([
      ['8080', 8080],
      [8080, 8080],
      ['1', 1],
      ['65535', 65535],
    ])('coerces %j to %i', (input, expected) => {
      const result = envSchema.parse({ DATABASE_URL: validUrl, PORT: input });
      expect(result.PORT).toBe(expected);
    });

    it.each(['0', '65536', '-1', '3000.5', 'abc'])('rejects %j', (value) => {
      const result = envSchema.safeParse({
        DATABASE_URL: validUrl,
        PORT: value,
      });
      expect(result.success).toBe(false);
    });
  });

  describe('DATABASE_URL', () => {
    it.each([
      'postgres://user:pw@localhost:5432/db',
      'postgresql://user:pw@db.example.com/db',
    ])('accepts %s', (url) => {
      expect(envSchema.parse({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
    });

    it('is required', () => {
      const result = envSchema.safeParse({});
      expect(result.success).toBe(false);
      expect(result.error?.issues.map((i) => i.path.join('.'))).toContain(
        'DATABASE_URL',
      );
    });

    it.each([
      'mysql://user:pw@localhost:3306/db',
      'http://localhost:5432/db',
      'not-a-url',
      '',
    ])('rejects %j', (url) => {
      const result = envSchema.safeParse({ DATABASE_URL: url });
      expect(result.success).toBe(false);
    });
  });

  describe('SHUTDOWN_TIMEOUT_MS', () => {
    it.each([
      ['0', 0],
      ['2500', 2500],
    ])('coerces %j to %i', (input, expected) => {
      const result = envSchema.parse({
        DATABASE_URL: validUrl,
        SHUTDOWN_TIMEOUT_MS: input,
      });
      expect(result.SHUTDOWN_TIMEOUT_MS).toBe(expected);
    });

    it.each(['-1', '1.5', 'soon'])('rejects %j', (value) => {
      const result = envSchema.safeParse({
        DATABASE_URL: validUrl,
        SHUTDOWN_TIMEOUT_MS: value,
      });
      expect(result.success).toBe(false);
    });
  });
});
