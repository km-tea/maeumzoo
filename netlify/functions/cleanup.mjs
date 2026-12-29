import { neon } from '@neondatabase/serverless';
import { purge } from '../lib/purge.mjs';

export default async () => {
  const sql = neon(process.env.DATABASE_URL);
  await purge((text, params = []) => sql.query(text, params));
};

export const config = { schedule: '@daily' };
