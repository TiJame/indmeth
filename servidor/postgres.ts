// O mesmo contrato do SQLite, em cima do Postgres.
import pg from 'pg';
import type { Sql } from '../worker/banco.ts';

pg.types.setTypeParser(20, Number);
const numerar = (c: string) => { let n = 0; return c.replace(/'[^']*'|\?/g, (x) => (x === '?' ? `$${++n}` : x)); };

export const ligar = (url: string) => {
  const casa = new pg.Pool({ connectionString: url, max: 1 });
  casa.on('error', (e) => console.error('Postgres', e.message));
  let agora: pg.PoolClient | null = null;
  const exec = async (c: string, ...v: any[]) => (await (agora ?? casa).query(numerar(c), v.map((x) => (x instanceof ArrayBuffer ? Buffer.from(x) : x)))).rows
    .map((l) => { for (const k in l) if (Buffer.isBuffer(l[k])) l[k] = new Uint8Array(l[k]).buffer; return l; });
  const sql: Sql = { exec, pg: true, colunas: async (t) => (await exec("SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ? ORDER BY ordinal_position", t)).map((x) => x.column_name) };
  const transacao = async <T>(f: () => Promise<T>): Promise<T> => {
    const c = await casa.connect(); agora = c;
    try { await c.query('BEGIN'); const r = await f(); await c.query('COMMIT'); return r; } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { agora = null; c.release(); }
  };
  return { sql, transacao, fim: () => casa.end() };
};
