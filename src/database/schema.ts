import type { IdempotencyStoredPayload } from '@nestjs/idempotency';
import {
  bigint,
  index,
  integer,
  json,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { CATEGORIES, type AnalysisResult } from '../analysis/analysis.types.js';

export const commentCategory = pgEnum('comment_category', CATEGORIES);

/** One submitted analysis: the original input plus the grouped result. */
export const analyses = pgTable('analyses', {
  id: uuid().defaultRandom().primaryKey(),
  codeSnippet: text('code_snippet').notNull(),
  comments: jsonb().$type<string[]>().notNull(),
  result: jsonb().$type<AnalysisResult>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/** One row per comment: the grouping, queryable by category. */
export const analysisComments = pgTable(
  'analysis_comments',
  {
    id: uuid().defaultRandom().primaryKey(),
    analysisId: uuid('analysis_id')
      .notNull()
      .references(() => analyses.id, { onDelete: 'cascade' }),
    position: integer().notNull(),
    text: text().notNull(),
    category: commentCategory().notNull(),
    matchedRules: jsonb('matched_rules')
      .$type<string[]>()
      .notNull()
      .default([]),
  },
  (t) => [
    index('analysis_comments_analysis_category_idx').on(
      t.analysisId,
      t.category,
    ),
    uniqueIndex('analysis_comments_analysis_position_uq').on(
      t.analysisId,
      t.position,
    ),
  ],
);

/** Idempotency records for `@Idempotent()` routes (docs.nestjs.com/reliability/idempotency). */
export const idempotencyKeys = pgTable(
  'idempotency_keys',
  {
    // SHA-256 of the record key: keys can be longer than an index entry allows.
    keyHash: text('key_hash').primaryKey(),
    key: text('key').notNull(),
    fingerprint: text('fingerprint').notNull(),
    // The attempt holding the lock; null once the record is completed.
    owner: text('owner'),
    // null while in flight. json, not jsonb: jsonb rejects "\u0000" in strings.
    response: json('response').$type<IdempotencyStoredPayload>(),
    // Epoch milliseconds.
    expiresAt: bigint('expires_at', { mode: 'number' }).notNull(),
  },
  (t) => [index('idempotency_keys_expires_at_idx').on(t.expiresAt)],
);

export type AnalysisRow = typeof analyses.$inferSelect;
export type AnalysisCommentRow = typeof analysisComments.$inferSelect;
