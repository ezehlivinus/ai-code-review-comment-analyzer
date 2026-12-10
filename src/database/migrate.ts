/**
 * Applies the SQL migrations in ./drizzle, as a release step separate from app boot
 * (docs.nestjs.com/data/drizzle). Used by the `migrate` service in docker-compose.yml.
 * Run: node dist/database/migrate.js
 */
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { envSchema } from '../common/config/env.schema.js';

async function run(): Promise<void> {
  const { DATABASE_URL } = envSchema
    .pick({ DATABASE_URL: true })
    .parse(process.env);
  const db = drizzle(DATABASE_URL);
  try {
    await migrate(db, { migrationsFolder: 'drizzle' });
    console.log('Migrations applied');
  } finally {
    await db.$client.end();
  }
}

try {
  await run();
} catch (err) {
  console.error('Migration failed:', err);
  process.exitCode = 1;
}
