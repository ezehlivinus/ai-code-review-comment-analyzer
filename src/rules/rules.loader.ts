import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import { rulesFileSchema } from './rules.schema.js';

export type RuleCategory = 'reliability' | 'security';

export interface CompiledRule {
  id: string;
  category: RuleCategory;
  weight: number;
  matchers: RegExp[];
}

export const CLASSIFICATION_RULES = Symbol('CLASSIFICATION_RULES');

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Whole-word, case-insensitive; a space or hyphen in the keyword also matches "-", "_" or whitespace. */
export function keywordToRegex(keyword: string): RegExp {
  const body = keyword
    .trim()
    .split(/[\s\-_]+/)
    .map(escapeRegex)
    .join('[\\s\\-_]+');
  return new RegExp(`(?<![\\w])${body}(?![\\w])`, 'i');
}

/** Reads, validates and compiles the rules file. Throws a descriptive error on any problem. */
export function loadRules(filePath: string): CompiledRule[] {
  const absolute = resolve(filePath);
  let raw: unknown;
  try {
    raw = parse(readFileSync(absolute, 'utf8'));
  } catch (err) {
    throw new Error(
      `Cannot read rules file ${absolute}: ${(err as Error).message}`,
    );
  }

  const result = rulesFileSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid rules file ${absolute}: ${details}`);
  }

  const { categories } = result.data;
  return (Object.keys(categories) as RuleCategory[]).flatMap((category) =>
    categories[category].map((rule) => ({
      id: rule.id,
      category,
      weight: rule.weight,
      matchers: [
        ...rule.keywords.map(keywordToRegex),
        ...rule.patterns.map((p) => new RegExp(p, 'i')),
      ],
    })),
  );
}
