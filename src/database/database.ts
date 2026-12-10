import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { relations } from './relations.js';

/** The injected Drizzle client type (docs.nestjs.com/data/drizzle). */
export type Database = NodePgDatabase<typeof relations>;
