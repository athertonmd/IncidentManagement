import pg from 'pg';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.warn('DATABASE_URL is not set — database queries will fail');
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
