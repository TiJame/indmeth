// Conversa com o banco do servidor próprio: JSON, com as imagens em base64.
const bytes = (v: unknown): Uint8Array | null => (v instanceof ArrayBuffer ? new Uint8Array(v) : ArrayBuffer.isView(v) ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength) : null);
export const fechar = (v: unknown): unknown => {
  const b = bytes(v);
  if (b) { let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return { $b: btoa(t) }; }
  if (Array.isArray(v)) return v.map(fechar);
  return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fechar(x)])) : v;
};
export const abrir = (v: any): any => {
  if (Array.isArray(v)) return v.map(abrir);
  if (!v || typeof v !== 'object') return v;
  return typeof v.$b === 'string' ? Uint8Array.from(atob(v.$b), (c) => c.charCodeAt(0)).buffer : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, abrir(x)]));
};

export class ForaDoAr extends Error { constructor(motivo: string) { super(`servidor fora do ar: ${motivo}`); this.name = 'ForaDoAr'; } }
/** Chama um método do banco no servidor próprio. */
export const chamarServidor = async (url: string, senha: string, metodo: string, args: unknown[], espera = 20_000): Promise<{ valor: any; acordar?: number }> => {
  const r = await fetch(`${url.replace(/\/$/, '')}/chamar`, { method: 'POST', headers: { Authorization: `Bearer ${senha}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ metodo, args: fechar(args) }), signal: AbortSignal.timeout(espera) }).catch((e) => { throw new ForaDoAr(String(e)); });
  const j = (await r.json().catch(() => null)) as { ok?: boolean; valor?: unknown; acordar?: number; erro?: string } | null;
  if (r.status === 401) throw new ForaDoAr('a senha BANCO_SENHA não confere');
  if (!j) throw new ForaDoAr(`resposta ${r.status}`);
  if (!j.ok) throw new Error(j.erro ?? 'erro no banco');
  return { valor: abrir(j.valor), acordar: j.acordar };
};
