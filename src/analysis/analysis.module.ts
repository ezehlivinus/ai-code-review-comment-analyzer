import { Module } from '@nestjs/common';
import { AnalysisController } from './analysis.controller.js';
import { AnalysisRepository } from './analysis.repository.js';
import { ClassifierService } from './classifier/classifier.service.js';
import { AnalyzeCommentsHandler } from './commands/analyze-comments.handler.js';
import { GetAnalysisHandler } from './queries/get-analysis.handler.js';

@Module({
  controllers: [AnalysisController],
  providers: [
    AnalysisRepository,
    ClassifierService,
    AnalyzeCommentsHandler,
    GetAnalysisHandler,
  ],
  exports: [AnalysisRepository, ClassifierService],
})
export class AnalysisModule {}
