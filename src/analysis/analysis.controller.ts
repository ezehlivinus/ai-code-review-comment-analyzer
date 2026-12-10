import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Idempotent } from '@nestjs/idempotency';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { AnalysisResponse } from './analysis.mapper.js';
import { AnalyzeCommentsCommand } from './commands/analyze-comments.command.js';
import {
  analysisIdSchema,
  analyzeSchema,
  type AnalyzeDto,
} from './dto/analyze.schema.js';
import { GetAnalysisQuery } from './queries/get-analysis.query.js';

@ApiTags('analysis')
@Controller()
export class AnalysisController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post('analyze')
  @ApiOperation({ summary: 'Classify review comments and store the analysis' })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description:
      'Retry-safe submissions: a repeated key replays the stored response.',
  })
  @ApiResponse({
    status: 201,
    description:
      'Grouped analysis (reliability / security / other) with its id.',
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed: `errors[]` lists `{ path, message }`.',
  })
  @ApiResponse({
    status: 409,
    description: 'Same Idempotency-Key is still being processed.',
  })
  @ApiResponse({
    status: 422,
    description: 'Idempotency-Key reused with a different body.',
  })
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
  @ApiOperation({ summary: 'Fetch a stored analysis by id' })
  @ApiResponse({
    status: 200,
    description: 'The stored analysis, same shape as POST /analyze.',
  })
  @ApiResponse({ status: 400, description: 'id is not a UUID.' })
  @ApiResponse({ status: 404, description: 'No analysis with this id.' })
  async findOne(
    @Param('id', { schema: analysisIdSchema }) id: string,
  ): Promise<AnalysisResponse> {
    return await this.queryBus.execute(new GetAnalysisQuery(id));
  }
}
