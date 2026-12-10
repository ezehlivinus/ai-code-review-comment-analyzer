import { Query } from '@nestjs/cqrs';
import type { AnalysisResponse } from '../analysis.mapper.js';

export class GetAnalysisQuery extends Query<AnalysisResponse> {
  constructor(public readonly id: string) {
    super();
  }
}
