import { neon } from '@neondatabase/serverless';
import { createApi } from '../lib/core.mjs';

let api;
export default async (req) => {
  if (!api) {
    const env = process.env;
    const missing = ['DATABASE_URL','TEACHER_PASSWORD','SESSION_SECRET'].filter(k => !env[k]);
    if (missing.length) return Response.json({ error: 'Netlify 환경 변수를 확인해 주세요: ' + missing.join(', ') }, { status: 500 });
    const sql = neon(env.DATABASE_URL);
    api = createApi((text, params = []) => sql.query(text, params), env);
  }
  return api(req);
};

export const config = { path: '/api' };
