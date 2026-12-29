// Fila do que demora: textos da IA e envio ao LinkedIn. Roda dentro do banco, fora do pedido de quem usa o portal.
import type { Dados, Post } from './banco.ts';
import { mandar, type Ambiente } from './contato.ts';
import { carta, seguro } from './emails.ts';
import { escrever } from './ia.ts';
import { enviarAoLinkedin } from './linkedin.ts';

const portalDe = (env: Ambiente) => env.SITE.replace('://', '://portal.');
const avisar = async (env: Ambiente, p: Post, erro = '', hora = false) => {
  if (!env.RESEND_API_KEY) return;
  const u = `${portalDe(env)}/portal/publicacoes?id=${p.id}`;
  const texto = hora ? [`Está na hora de publicar: "${p.titulo_pt}".`, 'Abra no celular ou no computador. O botão guarda a arte, copia o texto e abre a página da IndMeth.'] : erro ? [`A publicação "${p.titulo_pt}" não saiu no LinkedIn.`, erro] : [`O rascunho "${p.titulo_pt}" está pronto.`, 'Confira o texto, escolha a arte e aprove. Nada é publicado sem a sua aprovação.'];
  await mandar(env, `pauta-${p.id}-${erro ? Date.now() : hora ? `hora-${p.data}-${p.hora}` : 'pronta'}`, { from: 'Portal IndMeth <site@indmeth.com.br>', to: ['contato@indmeth.com.br'], reply_to: 'contato@indmeth.com.br', subject: hora ? `Hora de publicar: ${p.titulo_pt}` : erro ? 'Uma publicação não saiu' : `Para aprovar: ${p.titulo_pt}`, text: [...texto, u].join('\n\n'), html: carta('pt', [...texto.map(seguro), `<a href="${u}" style="color:#1F5AE4">Abrir no portal</a>`], env.SITE) }).catch(() => false);
};

export const trabalhar = async (env: Ambiente, d: Dados) => {
  await d.agendar();
  for (const p of await d.paraLembrar()) await avisar(env, p, '', true);
  for (const p of await d.porFazer()) {
    if (p.estado === 'gerando') {
      const refaz = !!p.texto_pt;
      try {
        const novo = await escrever(env, d, p);
        // Apagada ou editada no meio do caminho: não passa por cima.
        if ((await d.publicacao(p.id))?.estado !== 'gerando') continue;
        await d.gravarPublicacao({ ...p, ...novo.textos }, p.id);
        await d.gravarPauta(p.id, { estado: 'rascunho', erro: '', ...novo.pauta });
        await d.anotar('IA', 'publicacao', p.id, refaz ? 'Texto refeito' : 'Texto escrito');
        if (p.origem === 'programa' && !refaz) await avisar(env, { ...p, ...novo.textos });
      } catch (e) {
        const erro = e instanceof Error ? e.message : String(e);
        console.error('IA', p.id, erro);
        if ((await d.publicacao(p.id))?.estado !== 'gerando') continue;
        if (!refaz) await d.gravarPublicacao({ ...p, titulo_pt: 'Texto não gerado' }, p.id);
        await d.gravarPauta(p.id, { estado: refaz ? 'rascunho' : 'falhou', erro: erro.slice(0, 300) });
        await d.anotar('IA', 'publicacao', p.id, `Não gerou o texto: ${erro}`);
      }
    } else if (await d.tomar(p.id, 'fila', 'publicando')) {
      try {
        const { urn, link } = await enviarAoLinkedin(env, d, p);
        await d.gravarPauta(p.id, { estado: 'publicada', urn, erro: '', publicada: new Date().toISOString() });
        const atual = (await d.publicacao(p.id)) ?? p;
        await d.gravarPublicacao({ ...atual, link, no_ar: 1 }, p.id);
        await d.anotar('Portal', 'publicacao', p.id, 'Publicada no LinkedIn e no site');
      } catch (e) {
        const erro = e instanceof Error ? e.message : String(e);
        console.error('LinkedIn', p.id, erro);
        await d.gravarPauta(p.id, { estado: 'aprovada', erro: erro.slice(0, 300) });
        await d.anotar('Portal', 'publicacao', p.id, `Não saiu no LinkedIn: ${erro}`);
        await avisar(env, p, erro);
      }
    }
  }
  await d.agendar();
};
