import type { NestExpressApplication } from '@nestjs/platform-express';

/** HTTP-level setup shared by main.ts and e2e tests. Create the app with `bodyParser: false`. */
export function configureApp(
  app: NestExpressApplication,
): NestExpressApplication {
  app.useBodyParser('json', { limit: '1mb' });
  app.enableShutdownHooks();
  return app;
}
