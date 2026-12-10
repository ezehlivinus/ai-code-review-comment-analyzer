import { z } from 'zod';

const isValidRegex = (source: string) => {
  try {
    new RegExp(source, 'i');
    return true;
  } catch {
    return false;
  }
};

const ruleSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/, 'id must be kebab-case'),
  weight: z.number().int().min(1).max(10).default(1),
  keywords: z.array(z.string().trim().min(1)).default([]),
  patterns: z
    .array(z.string().min(1).refine(isValidRegex, 'invalid regular expression'))
    .default([]),
});

export const rulesFileSchema = z
  .strictObject({
    version: z.literal(1),
    categories: z.strictObject({
      reliability: z.array(ruleSchema).min(1),
      security: z.array(ruleSchema).min(1),
    }),
  })
  .superRefine((file, ctx) => {
    const seen = new Set<string>();
    for (const [category, rules] of Object.entries(file.categories)) {
      rules.forEach((rule, i) => {
        if (seen.has(rule.id)) {
          ctx.addIssue({
            code: 'custom',
            path: ['categories', category, i, 'id'],
            message: `duplicate rule id "${rule.id}"`,
          });
        }
        seen.add(rule.id);
        if (rule.keywords.length === 0 && rule.patterns.length === 0) {
          ctx.addIssue({
            code: 'custom',
            path: ['categories', category, i],
            message: 'rule needs at least one keyword or pattern',
          });
        }
      });
    }
  });

export type RulesFile = z.infer<typeof rulesFileSchema>;
