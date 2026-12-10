import { defineRelations } from 'drizzle-orm';
import * as schema from './schema.js';

export const relations = defineRelations(schema, (r) => ({
  analyses: {
    commentRows: r.many.analysisComments(),
  },
  analysisComments: {
    analysis: r.one.analyses({
      from: r.analysisComments.analysisId,
      to: r.analyses.id,
    }),
  },
}));
