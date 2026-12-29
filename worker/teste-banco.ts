// Banco vazio para os testes: SQLite na memória ou, com PG_TESTE, um Postgres de verdade, apagado a cada teste.
import { DatabaseSync } from 'node:sqlite';
import { Banco } from './banco.ts';

const naMemoria = async () => {
  const db = new DatabaseSync(':memory:');
  const exec = async (c: string, ...v: any[]) => {
    const linhas = db.prepare(c).all(...v.map((x) => (x instanceof ArrayBuffer ? new Uint8Array(x) : x))) as Record<string, any>[];
    // O armazenamento de verdade devolve ArrayBuffer.
    for (const l of linhas) for (const k in l) if (l[k] instanceof Uint8Array) l[k] = l[k].slice().buffer;
    return linhas.map((l) => ({ ...l }));
  };
  const banco = new Banco({ exec, colunas: async (t) => (await exec(`PRAGMA table_info(${t})`)).map((x) => x.name) }); await banco.pronto();
  return { banco, cru: async (c: string) => { if (/^\s*(INSERT|UPDATE|DELETE)/.test(c)) { db.exec(c); return []; } return exec(c); } };
};
let casa: any;
export const novoBanco = async () => {
  if (process.env.PG_TESTE) {
    const { ligar } = await import('../servidor/postgres.ts');
    const { sql } = (casa ??= ligar(process.env.PG_TESTE));
    for (const c of ['DROP SCHEMA public CASCADE', 'CREATE SCHEMA public']) await sql.exec(c);
    const banco = new Banco(sql); await banco.pronto();
    return { banco, cru: (c: string) => sql.exec(c) };
  }
  return naMemoria();
};
/** O outro lado da cópia: sempre SQLite, como na Cloudflare. */
export const segundoBanco = async () => ({ ...(await naMemoria()), soltar: async () => {} });
