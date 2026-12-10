import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { HealthIndicatorService } from '@nestjs/terminus';
import { sql } from 'drizzle-orm';
import type { Database } from '../database/database.js';

/** Readiness check: `SELECT 1` through Drizzle; failures and timeouts report `down` (503). */
@Injectable()
export class DatabaseHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    @InjectDrizzle() private readonly db: Database,
  ) {}

  isHealthy(key = 'database') {
    return this.healthIndicatorService
      .check(key)
      .attempt(async () => {
        // Return nothing: the raw pg result must not leak into the response.
        await this.db.execute(sql`select 1`);
      })
      .withTimeout('1s');
  }
}
