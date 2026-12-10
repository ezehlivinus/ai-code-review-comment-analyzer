import { NotFoundException } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import {
  toAnalysisResponse,
  type AnalysisResponse,
} from '../analysis.mapper.js';
import { AnalysisRepository } from '../analysis.repository.js';
import { GetAnalysisQuery } from './get-analysis.query.js';

@QueryHandler(GetAnalysisQuery)
export class GetAnalysisHandler implements IQueryHandler<GetAnalysisQuery> {
  constructor(private readonly repository: AnalysisRepository) {}

  async execute({ id }: GetAnalysisQuery): Promise<AnalysisResponse> {
    const row = await this.repository.findById(id);
    if (!row) throw new NotFoundException(`Analysis ${id} not found`);
    return toAnalysisResponse(row);
  }
}
