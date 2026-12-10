import { BadRequestException } from '@nestjs/common';
import type { StandardSchemaV1 } from '@standard-schema/spec';

export interface ValidationErrorItem {
  path: string;
  message: string;
}

const segmentKey = (
  segment: PropertyKey | StandardSchemaV1.PathSegment,
): string => String(typeof segment === 'object' ? segment.key : segment);

export function toValidationErrors(
  issues: readonly StandardSchemaV1.Issue[],
): ValidationErrorItem[] {
  return issues.map((issue) => ({
    path: issue.path?.map(segmentKey).join('.') ?? '',
    message: issue.message,
  }));
}

/** Turns Standard Schema issues into a 400 with a stable `{ path, message }[]` shape. */
export function validationExceptionFactory(
  issues: readonly StandardSchemaV1.Issue[],
): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    error: 'Bad Request',
    message: 'Validation failed',
    errors: toValidationErrors(issues),
  });
}
