import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { Database } from '../database/database.js';
import {
  analyses,
  analysisComments,
  type AnalysisRow,
} from '../database/schema.js';
import type { AnalysisResult, ClassifiedComment } from './analysis.types.js';

export interface CreateAnalysisInput {
  codeSnippet: string;
  comments: string[];
  result: AnalysisResult;
  classified: ClassifiedComment[];
}

@Injectable()
export class AnalysisRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** Persists the analysis and one row per comment atomically. */
  async create(input: CreateAnalysisInput): Promise<AnalysisRow> {
    return await this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(analyses)
        .values({
          codeSnippet: input.codeSnippet,
          comments: input.comments,
          result: input.result,
        })
        .returning();

      if (input.classified.length > 0) {
        await tx.insert(analysisComments).values(
          input.classified.map((c) => ({
            analysisId: row.id,
            position: c.index,
            text: c.comment,
            category: c.category,
            matchedRules: c.matchedRules,
          })),
        );
      }
      return row;
    });
  }

  async findById(id: string): Promise<AnalysisRow | null> {
    const row = await this.db.query.analyses.findFirst({ where: { id } });
    return row ?? null;
  }
}
