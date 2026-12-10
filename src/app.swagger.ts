import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/**
 * OpenAPI docs at /docs (UI) and /docs-json (docs.nestjs.com/openapi/introduction).
 * Request schemas come straight from the zod schemas on @Body/@Param.
 * Not mounted in production: these routes are always public.
 */
export function setupSwagger(app: INestApplication): void {
  if (process.env.NODE_ENV === 'production') return;

  const config = new DocumentBuilder()
    .setTitle('AI Code Review Comment Analyzer')
    .setDescription(
      'Groups AI-generated code review comments into reliability, security and other using YAML keyword rules.',
    )
    .setVersion('1.0')
    .build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config),
  );
}
