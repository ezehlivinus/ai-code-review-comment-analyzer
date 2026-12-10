import { Command } from '@nestjs/cqrs';
import type { AnalysisResponse } from '../analysis.mapper.js';

export class AnalyzeCommentsCommand extends Command<AnalysisResponse> {
  constructor(
    public readonly codeSnippet: string,
    public readonly comments: string[],
  ) {
    super();
  }
}
