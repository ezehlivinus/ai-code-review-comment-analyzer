import type { AnalysisRow } from '../database/schema.js';
import type { AnalysisResult } from './analysis.types.js';

export interface AnalysisResponse extends AnalysisResult {
  id: string;
  created_at: string;
  code_snippet: string;
  comments: string[];
}

export function toAnalysisResponse(row: AnalysisRow): AnalysisResponse {
  return {
    id: row.id,
    created_at: row.createdAt.toISOString(),
    code_snippet: row.codeSnippet,
    comments: row.comments,
    ...row.result,
  };
}
