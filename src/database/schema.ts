import {
  index,
  integer,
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

export type AnalysisRow = typeof analyses.$inferSelect;
export type AnalysisCommentRow = typeof analysisComments.$inferSelect;
