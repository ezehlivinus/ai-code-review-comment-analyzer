import { existsSync } from 'node:fs';

// Load the local .env first (e.g. a custom DB_PORT), then fall back to the
// .env.example defaults for anything still unset. Real env vars always win.
if (existsSync('.env')) process.loadEnvFile('.env');
process.env.DATABASE_URL ??=
  'postgres://analyzer:analyzer@localhost:5433/analyzer';
process.env.NODE_ENV ??= 'test';
