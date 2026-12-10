import { Module } from '@nestjs/common';
import { IdempotencyModule as NestIdempotencyModule } from '@nestjs/idempotency';
import { DrizzleIdempotencyStore } from './drizzle-idempotency.store.js';

/**
 * Idempotency-Key support backed by PostgreSQL.
 * `scope: false` = one shared key namespace (no auth yet); scope by user once JWT lands.
 */
@Module({
  imports: [NestIdempotencyModule.forRoot({ scope: false })],
  // Registers itself with IdempotencyStorage when Nest creates it.
  providers: [DrizzleIdempotencyStore],
})
export class IdempotencyModule {}
