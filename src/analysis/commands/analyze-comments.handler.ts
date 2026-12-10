import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import {
  toAnalysisResponse,
  type AnalysisResponse,
} from '../analysis.mapper.js';
import { AnalysisRepository } from '../analysis.repository.js';
import { ClassifierService } from '../classifier/classifier.service.js';
import { AnalyzeCommentsCommand } from './analyze-comments.command.js';

@CommandHandler(AnalyzeCommentsCommand)
export class AnalyzeCommentsHandler implements ICommandHandler<AnalyzeCommentsCommand> {
  constructor(
    private readonly classifier: ClassifierService,
    private readonly repository: AnalysisRepository,
  ) {}

  async execute({
    codeSnippet,
    comments,
  }: AnalyzeCommentsCommand): Promise<AnalysisResponse> {
    const classified = this.classifier.classify(comments);
    const result = this.classifier.group(classified);
    const row = await this.repository.create({
      codeSnippet,
      comments,
      result,
      classified,
    });
    return toAnalysisResponse(row);
  }
}
