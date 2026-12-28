// Confere o crachá que o Cloudflare Access põe em cada pedido. Sem configuração ou com crachá inválido, ninguém entra.
export interface AmbienteAcesso { ACESSO_TIME?: string; ACESSO_AUD?: string }
type Chave = JsonWebKey & { kid: string };

let guardadas: { time: string; em: number; chaves: Chave[] } | undefined;
const HORA = 3_600_000;

const bytes = (t: string) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const ler = (t: string) => JSON.parse(new TextDecoder().decode(bytes(t))) as Record<string, unknown>;

const buscar = async (time: string, kid: string) => {
  const idade = Date.now() - (guardadas?.em ?? 0);
  const achada = guardadas?.time === time ? guardadas.chaves.find((c) => c.kid === kid) : undefined;
  // Chave desconhecida só provoca nova busca depois de um minuto.
  if (guardadas?.time === time && (achada ? idade < HORA : idade < 60_000)) return achada;
  const r = await fetch(`https://${time}/cdn-cgi/access/certs`);
  if (!r.ok) return undefined;
  guardadas = { time, em: Date.now(), chaves: ((await r.json()) as { keys: Chave[] }).keys };
  return guardadas.chaves.find((c) => c.kid === kid);
};

/** Devolve o e-mail de quem entrou, ou null. */
export const quemEntrou = async (pedido: Request, env: AmbienteAcesso): Promise<string | null> => {
  const { ACESSO_TIME: time, ACESSO_AUD: aud } = env;
  const cracha = pedido.headers.get('Cf-Access-Jwt-Assertion');
  if (!time || !aud || !cracha) return null;
  try {
    const [cabeca, corpo, assinatura, sobra] = cracha.split('.');
    if (!assinatura || sobra !== undefined) return null;
    const { alg, kid } = ler(cabeca);
    if (alg !== 'RS256' || typeof kid !== 'string') return null;
    const chave = await buscar(time, kid);
    if (!chave) return null;
    const regra = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const publica = await crypto.subtle.importKey('jwk', { kty: chave.kty, n: chave.n, e: chave.e }, regra, false, ['verify']);
    if (!(await crypto.subtle.verify(regra.name, publica, bytes(assinatura), new TextEncoder().encode(`${cabeca}.${corpo}`)))) return null;
    const d = ler(corpo);
    const agora = Date.now() / 1000;
    if (d.iss !== `https://${time}` || ![d.aud].flat().includes(aud)) return null;
    if (typeof d.exp !== 'number' || d.exp <= agora || (typeof d.nbf === 'number' && d.nbf > agora + 60)) return null;
    return typeof d.email === 'string' && d.email ? d.email : null;
  } catch {
    return null;
  }
};
