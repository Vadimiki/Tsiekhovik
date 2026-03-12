import pkg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

const { Pool } = pkg;

// Build connection from individual PG* env vars (Replit built-in DB)
// to avoid relying on DATABASE_URL which may point to an external provider
function getConnectionConfig() {
  if (process.env.PGHOST && process.env.PGUSER && process.env.PGPASSWORD && process.env.PGDATABASE) {
    return {
      host: process.env.PGHOST,
      port: parseInt(process.env.PGPORT || '5432'),
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE,
      ssl: process.env.PGHOST?.includes('replit') || process.env.PGHOST?.includes('neon')
        ? { rejectUnauthorized: false }
        : false,
    };
  }

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
  }

  return { connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } };
}

export const pool = new Pool(getConnectionConfig());
export const db = drizzle({ client: pool, schema });
