import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Idempotent } from '@nestjs/idempotency';
import type { AnalysisResponse } from './analysis.mapper.js';
import { AnalyzeCommentsCommand } from './commands/analyze-comments.command.js';
import {
  analysisIdSchema,
  analyzeSchema,
  type AnalyzeDto,
} from './dto/analyze.schema.js';
import { GetAnalysisQuery } from './queries/get-analysis.query.js';

@Controller()
export class AnalysisController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post('analyze')
  @HttpCode(201)
  @Idempotent() // optional Idempotency-Key header; retries replay the stored result
  async analyze(
    @Body({ schema: analyzeSchema }) body: AnalyzeDto,
  ): Promise<AnalysisResponse> {
    return await this.commandBus.execute(
      new AnalyzeCommentsCommand(body.code_snippet, body.comments),
    );
  }

  @Get('analyses/:id')
  async findOne(
    @Param('id', { schema: analysisIdSchema }) id: string,
  ): Promise<AnalysisResponse> {
    return await this.queryBus.execute(new GetAnalysisQuery(id));
  }
}
