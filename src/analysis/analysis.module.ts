import { Module } from '@nestjs/common';
import { AnalysisRepository } from './analysis.repository.js';
import { ClassifierService } from './classifier/classifier.service.js';

@Module({
  providers: [AnalysisRepository, ClassifierService],
  exports: [AnalysisRepository, ClassifierService],
})
export class AnalysisModule {}
