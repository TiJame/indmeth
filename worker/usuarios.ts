// Quem usa o portal: convite por e-mail, primeiro acesso, perfil, funções, níveis e bloqueio.
import { dados, type Dados, type Nivel, type Usuario } from './banco.ts';
import { mandar, type Ambiente } from './contato.ts';
import { carta, seguro } from './emails.ts';
import { abrir, donos } from './entrada.ts';
import { cadastroNomes, cpfCerto, senhaRuim, type Cadastro } from './pessoa.ts';
import { lerImagem } from './publicacoes.ts';
import { abas, avatar, campo, cifra, dia, ehId, erro, escolha, h, icone, ir, limpo, linhaTempo, pagina, topo, type Quem, maisAcoes } from './tela.ts';

export const niveis: Record<Nivel, [string, string]> = {
  1: ['Colaborador', 'Clientes, agenda e rascunhos de publicações. Não vê orçamentos, não aprova e não apaga.'],
  2: ['Gestor', 'Tudo do nível 1, mais orçamentos, aprovação de publicações, programação da IA, assinantes e acessos do site.'],
  3: ['Administrador', 'Tudo do nível 2, mais convidar, editar e bloquear usuários, funções, histórico e ajustes.'],
};
const estados = { convidado: ['aviso', 'Convidado'], ativo: ['bom', 'Ativo'], bloqueado: ['ruim', 'Bloqueado'] } as const;
const seloDe = (u: Usuario) => (u.estado === 'convidado' && u.vence < Date.now() ? '<span class="selo ruim">Convite vencido</span>' : `<span class="selo ${estados[u.estado][0]}">${estados[u.estado][1]}</span>`);
const elo = (env: Ambiente, u: Usuario) => `${env.SITE.replace('://', '://portal.')}/portal/convite?t=${u.convite}`;
const lerNivel = (t: string): Nivel | null => (['1', '2', '3'].includes(t) ? (Number(t) as Nivel) : null);
const estadosBr = Object.fromEntries(['', 'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'].map((x) => [x, x || 'Escolha']));

const escolhaNivel = (atual = 0) => `<fieldset class="niveis"><legend>Nível de acesso</legend>${([1, 2, 3] as const).map((n) => `<label><input type="radio" name="nivel" value="${n}" required${n === atual ? ' checked' : ''}><span><b>${n}. ${niveis[n][0]}</b><small>${niveis[n][1]}</small></span></label>`).join('')}</fieldset>`;
const escolhaFuncao = (l: string[], atual = '') => escolha('funcao', 'Função', Object.fromEntries([...(atual && !l.includes(atual) ? [atual] : []), ...l].map((f) => [f, f])), atual || l[0]);
const campoFoto = (u: Pick<Usuario, 'nome' | 'email' | 'foto'>) => `<div class="foto-eu" data-foto-eu><span class="eu grande">${avatar(u)}</span><div><label class="botao claro curto">${u.foto ? 'Trocar foto' : 'Escolher foto'}<input type="file" accept="image/*" hidden></label>${u.foto ? '<button type="button" class="elo" data-sem-foto>Tirar foto</button>' : ''}</div><input type="hidden" name="foto"></div>`;
/** O CEP preenche rua, bairro, cidade e estado. */
const camposPessoa = (c: Cadastro) => `<div class="grade">${campo('telefone', cadastroNomes.telefone, c.telefone, 'tel', 'autocomplete="tel" data-mascara="telefone"')}${campo('cpf', cadastroNomes.cpf, c.cpf, 'text', 'inputmode="numeric" data-mascara="cpf"')}${campo('nascimento', cadastroNomes.nascimento, c.nascimento, 'date', 'autocomplete="bday"')}</div>
<div class="grade endereco" data-endereco>${campo('cep', cadastroNomes.cep, c.cep, 'text', 'inputmode="numeric" autocomplete="postal-code" data-mascara="cep"')}${campo('rua', cadastroNomes.rua, c.rua, 'text', 'autocomplete="address-line1"')}${campo('numero', cadastroNomes.numero, c.numero)}${campo('complemento', cadastroNomes.complemento, c.complemento)}${campo('bairro', cadastroNomes.bairro, c.bairro)}${campo('cidade', cadastroNomes.cidade, c.cidade, 'text', 'autocomplete="address-level2"')}${escolha('uf', cadastroNomes.uf, estadosBr, c.uf ?? '')}</div>`;
const lerPessoa = (f: URLSearchParams): { c: Cadastro; ruim: string } => {
  const c = Object.fromEntries((Object.keys(cadastroNomes) as (keyof Cadastro)[]).map((k) => [k, limpo(f, k, 160)]).filter(([, v]) => v)) as Cadastro;
  const cep = (c.cep ?? '').replace(/\D/g, '');
  return { c, ruim: c.cpf && !cpfCerto(c.cpf) ? 'Confira o CPF.' : cep && cep.length !== 8 ? 'Confira o CEP.' : c.uf && !(c.uf in estadosBr) ? 'Confira o estado.' : '' };
};
/** Foto quadrada, já reduzida no navegador. */
const lerFoto = (f: URLSearchParams) => { const t = f.get('foto') ?? ''; return t.length > 400_000 ? null : lerImagem(t); };
const guardarFoto = async (d: Dados, i: string, f: URLSearchParams) => { const b = lerFoto(f); if (b || f.get('foto') === 'tirar') await d.trocarFoto(i, b); };

const convidarPorEmail = async (env: Ambiente, u: Usuario, quem: Quem) => {
  if (!env.RESEND_API_KEY) return false;
  const link = elo(env, u), texto = [`${quem.nome || 'A equipe da IndMeth'} convidou você para o Portal IndMeth, como ${u.funcao}.`, 'Abra o link para criar sua senha e completar o cadastro. Ele vale por sete dias e serve uma vez.'];
  return mandar(env, `convite-${u.id}-${u.vence}`, { from: 'Portal IndMeth <site@indmeth.com.br>', to: [u.email], reply_to: 'contato@indmeth.com.br', subject: 'Seu acesso ao Portal IndMeth', text: [...texto, link, 'Se você não esperava este convite, ignore a mensagem.'].join('\n\n'), html: carta('pt', [...texto.map(seguro), `<a href="${link}" style="display:inline-block;background:#1F5AE4;color:#ffffff;font-weight:bold;text-decoration:none;padding:13px 26px;border-radius:24px">Criar meu acesso</a>`, 'Se você não esperava este convite, ignore a mensagem.'], env.SITE) }).catch(() => false);
};

// ---------- primeiro acesso ----------
const estiloConvite = 'body{background:var(--noite)}main{max-width:720px;padding:34px 18px 60px}main>img{width:170px;display:block;margin-bottom:26px}main>h1,main>p{color:#fff}main>p{margin-bottom:22px}main .cartao{color:var(--noite)}main form>button{width:100%;min-height:54px;font-size:18px;border-radius:27px}';
const telaConvite = (u: Usuario, t: string, aviso = '', f?: URLSearchParams) => pagina({ titulo: 'Criar acesso', status: aviso ? 400 : 200, extra: estiloConvite, corpo: `<img src="/marca/logo-claro.svg" alt="IndMeth"><h1>Crie seu acesso</h1><p>${h(u.email)} · ${h(u.funcao)}</p>${aviso && `<p class="alerta" role="alert">${h(aviso)}</p>`}
<form method="post" action="/portal/convite"><input type="hidden" name="t" value="${h(t)}"><input type="email" name="email" value="${h(u.email)}" autocomplete="username" hidden>
<section class="cartao">${campo('nome', 'Nome completo', f?.get('nome') ?? '', 'text', 'required autocomplete="name"')}<div class="grade"><label>Senha<input type="password" name="senha" autocomplete="new-password" minlength="10" maxlength="200" required></label><label>Repita a senha<input type="password" name="senha2" autocomplete="new-password" maxlength="200" required></label></div><p class="nota">Use 10 caracteres ou mais.</p></section>
<section class="cartao"><h2>Seus dados</h2><p class="nota">Pode completar depois, em Meu perfil. Só você e os administradores do portal veem.</p>${campoFoto(u)}${camposPessoa(f ? lerPessoa(f).c : {})}</section><button>Criar acesso e entrar</button></form>` });
export const aceitarConvite = async (busca: URLSearchParams, f: URLSearchParams | null, env: Ambiente) => {
  const d = dados(env), t = (f ?? busca).get('t') ?? '', u = await d.convite(t);
  if (!u) return pagina({ titulo: 'Convite', status: 404, extra: estiloConvite, corpo: '<img src="/marca/logo-claro.svg" alt="IndMeth"><h1>Este convite não vale mais</h1><p>Ele venceu ou já foi usado. Peça outro a quem convidou você.</p><p><a class="botao" href="/portal">Já tenho acesso</a></p>' });
  if (!f) return telaConvite(u, t);
  const nome = limpo(f, 'nome', 120), senha = f.get('senha') ?? '', { c, ruim } = lerPessoa(f);
  const falta = !nome ? 'Falta o nome.' : senhaRuim(senha, u.email) || (senha !== f.get('senha2') ? 'As senhas não são iguais.' : ruim);
  if (falta) return telaConvite(u, t, falta, f);
  const novo = await d.aceitar(t, nome, senha, JSON.stringify(c));
  if (!novo) return erro(409, 'Este convite já foi usado.');
  await guardarFoto(d, novo.id, f);
  await d.anotar(novo.email, 'usuario', novo.id, 'Criou o acesso ao portal');
  return ir('/portal', await abrir(env, novo));
};

// ---------- meu perfil ----------
export const perfil = async (_b: URLSearchParams, f: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  const d = dados(env), u = (await d.usuario(quem.id))!;
  if (f) {
    const acao = limpo(f, 'acao');
    if (acao === 'senha') {
      const nova = f.get('senha') ?? '', ruim = senhaRuim(nova, u.email) || (nova !== f.get('senha2') ? 'As senhas não são iguais.' : '');
      if (ruim) return erro(400, ruim);
      if (u.tem_senha && !(await d.entrarComSenha(u.email, f.get('atual') ?? ''))) return erro(403, 'A senha atual não confere.');
      await d.mudarSenha(u.id, nova);
      await d.anotar(u.email, 'usuario', u.id, u.tem_senha ? 'Trocou a senha' : 'Criou a senha');
      return ir('/portal/perfil', await abrir(env, u));
    }
    if (acao === 'sair') { await d.fecharTudo(u.email); await d.anotar(u.email, 'acesso', u.id, 'Desconectou os outros aparelhos'); return ir('/portal/perfil', await abrir(env, u)); }
    if (acao !== 'salvar') return erro(400, 'Ação inválida.');
    const { c, ruim } = lerPessoa(f), nome = limpo(f, 'nome', 120);
    if (!nome || ruim) return erro(400, ruim || 'Falta o nome.');
    await d.gravarUsuario(u.id, { nome, cadastro: JSON.stringify(c) });
    await guardarFoto(d, u.id, f);
    await d.anotar(u.email, 'usuario', u.id, 'Atualizou o próprio perfil');
    return ir('/portal/perfil');
  }
  return pagina({ titulo: 'Meu perfil', quem, aqui: '/perfil', corpo: `${topo(u.nome || 'Meu perfil', '', h(`Matrícula ${u.matricula} · ${u.email} · ${u.funcao} · nível ${u.nivel}, ${niveis[u.nivel][0].toLowerCase()}`))}${abas([
    ['dados', 'Meus dados', `<form method="post" action="/portal/perfil"><section class="cartao">${campoFoto(u)}${campo('nome', 'Nome completo', u.nome, 'text', 'required autocomplete="name"')}${camposPessoa(JSON.parse(u.cadastro))}<p class="nota">Só você e os administradores do portal veem estes dados.</p></section><div class="rodape"><button name="acao" value="salvar">Salvar</button></div></form>`],
    ['senha', 'Senha e acesso', `<form method="post" action="/portal/perfil"><section class="cartao"><h2>${u.tem_senha ? 'Trocar a senha' : 'Criar uma senha'}</h2>${u.tem_senha ? '<label>Senha atual<input type="password" name="atual" autocomplete="current-password" maxlength="200" required></label>' : '<p>Hoje você entra com o código por e-mail. Com uma senha, os dois caminhos valem.</p>'}<div class="grade"><label>Nova senha<input type="password" name="senha" autocomplete="new-password" minlength="10" maxlength="200" required></label><label>Repita a nova senha<input type="password" name="senha2" autocomplete="new-password" maxlength="200" required></label></div><button name="acao" value="senha">${u.tem_senha ? 'Trocar senha' : 'Criar senha'}</button></section></form><section class="cartao"><h2>Outros aparelhos</h2><form method="post" action="/portal/perfil"><button class="claro" name="acao" value="sair" data-confirma="Sair do portal em todos os outros aparelhos?">Sair dos outros aparelhos</button></form></section>`],
  ])}` });
};

// ---------- administração ----------
const telaFuncoes = (quem: Quem, l: string[], uso: Map<string, number>) => pagina({ titulo: 'Funções', quem, aqui: '/usuarios', corpo: `${topo('Funções', '', 'Dizem o que a pessoa faz. O que ela pode acessar depende do nível.')}<section class="cartao"><ul class="estado">${l.map((f) => `<li><form class="funcao" method="post" action="/portal/usuarios"><input type="hidden" name="de" value="${h(f)}"><input name="funcao" value="${h(f)}" maxlength="60" aria-label="Nome da função" required><button class="claro " name="acao" value="renomear">Salvar</button>${uso.get(f) || l.length < 2 ? '' : `<button class="risco leve curto" name="acao" value="tirar" formnovalidate aria-label="Apagar ${h(f)}" data-confirma="Apagar a função ${h(f)}?">${icone('apagar')}</button>`}<small>${uso.get(f) ?? 0} ${uso.get(f) === 1 ? 'pessoa' : 'pessoas'}</small></form></li>`).join('')}</ul></section><form method="post" action="/portal/usuarios"><section class="cartao em-linha">${campo('funcao', 'Nova função', '', 'text', 'required')}<button name="acao" value="adicionar">${icone('mais')}Adicionar</button></section></form>` });

const telaConvidar = (quem: Quem, l: string[]) => pagina({ titulo: 'Convidar', quem, aqui: '/usuarios', corpo: `${topo('Convidar para o portal', '', 'A pessoa recebe um link para criar a senha e completar os dados.')}<form method="post" action="/portal/usuarios"><section class="cartao">${campo('email', 'E-mail', '', 'email', 'required autofocus')}${escolhaFuncao(l)}${escolhaNivel(1)}</section><div class="rodape"><button name="acao" value="convidar">${icone('enviar')}Enviar convite</button></div></form>` });

const telaUsuario = async (env: Ambiente, quem: Quem, u: Usuario, busca: URLSearchParams) => {
  const d = dados(env), [l, passado] = await Promise.all([d.funcoes(), d.historico('', '', 40, u.email)]), eu = u.id === quem.id;
  const convite = u.estado === 'convidado' ? `<section class="cartao tinta"><h2>${icone('enviar')}Convite</h2>${busca.has('sem-email') ? '<p class="alerta">O e-mail não saiu. Copie o link e envie você mesmo.</p>' : ''}<p>${u.vence > Date.now() ? `Vale até ${h(dia(new Date(u.vence - 10_800_000).toISOString().slice(0, 10)))}.` : 'Este convite venceu.'}</p><form method="post" action="/portal/usuarios" class="acoes"><input type="hidden" name="id" value="${u.id}">${u.vence > Date.now() ? `<button type="button" class="claro" data-copia-texto="${h(elo(env, u))}">${icone('copiar')}Copiar link</button>` : ''}<button class="claro" name="acao" value="reenviar">Enviar de novo</button></form></section>` : '';
  const matricula = `${campo('matricula', 'Matrícula', u.matricula, 'text', 'inputmode="numeric" pattern="20[0-9]{6}" maxlength="8" required')}<p class="nota">Ano e quatro números. Se outra pessoa já usa a matrícula, as duas trocam entre si.</p>`;
  const acesso = u.dono ? `<section class="cartao"><p>Conta principal do portal: sempre nível 3 e não pode ser bloqueada. A lista fica na Cloudflare, em PORTAL_EMAILS.</p>${matricula}${escolhaFuncao(l, u.funcao)}</section>` : `<section class="cartao">${matricula}${escolhaFuncao(l, u.funcao)}${eu ? '<p class="nota">Outra pessoa de nível 3 precisa mudar o seu nível.</p>' : escolhaNivel(u.nivel)}</section>`;
  const pessoais = `<section class="cartao">${campoFoto(u)}${campo('nome', 'Nome completo', u.nome)}${camposPessoa(JSON.parse(u.cadastro))}</section>`;
  const barrar = u.dono || eu ? '' : u.estado === 'bloqueado' ? `<button class="claro" name="acao" value="liberar" formnovalidate>Desbloquear</button><button class="risco leve" name="acao" value="apagar" formnovalidate data-confirma="Apagar a conta de ${h(u.nome || u.email)} e todos os dados pessoais?">${icone('apagar')}Apagar</button>` : u.estado === 'ativo' ? `<button class="risco leve" name="acao" value="bloquear" formnovalidate data-confirma="Bloquear ${h(u.nome || u.email)}? O acesso termina na hora, em todos os aparelhos.">${icone('cadeado')}Bloquear</button>` : `<button class="risco leve" name="acao" value="apagar" formnovalidate data-confirma="Cancelar o convite de ${h(u.email)}?">${icone('apagar')}Cancelar convite</button>`;
  return pagina({ titulo: u.nome || u.email, quem, aqui: '/usuarios', corpo: `${topo(u.nome || u.email, seloDe(u), h([`Matrícula ${u.matricula}`, u.nome && u.email, u.por && `convite de ${u.por}`, u.entrou ? `último acesso em ${dia(new Date(Date.parse(u.entrou) - 10_800_000).toISOString().slice(0, 10))}` : 'ainda não entrou'].filter(Boolean).join(' · ')))}${convite}<form method="post" action="/portal/usuarios"><input type="hidden" name="id" value="${u.id}">${abas([['acesso', 'Acesso', acesso], ['dados', 'Dados', pessoais], ['historico', 'Histórico', `<section class="cartao">${linhaTempo(passado)}</section>`]])}<div class="rodape"><button name="acao" value="salvar">Salvar</button>${maisAcoes(barrar)}</div></form>` });
};

const gravar = async (f: URLSearchParams, env: Ambiente, quem: Quem) => {
  const d = dados(env), acao = limpo(f, 'acao'), funcao = limpo(f, 'funcao', 60), l = await d.funcoes();
  if (acao === 'adicionar' || acao === 'renomear') {
    const de = limpo(f, 'de', 60);
    if (!funcao) return erro(400, 'Falta o nome da função.');
    if (l.some((x) => x.toLowerCase() === funcao.toLowerCase() && x !== de)) return erro(400, 'Essa função já existe.');
    if (acao === 'adicionar') await d.gravarFuncoes([...l, funcao].slice(0, 40));
    else if (l.includes(de)) await d.gravarFuncoes(l.map((x) => (x === de ? funcao : x)), de, funcao);
    await d.anotar(quem.email, 'usuario', '', acao === 'adicionar' ? `Função criada: ${funcao}` : `Função renomeada: ${de} para ${funcao}`);
    return ir('/portal/usuarios?funcoes');
  }
  if (acao === 'tirar') {
    const de = limpo(f, 'de', 60);
    if ((await d.usuarios()).some((u) => u.funcao === de)) return erro(400, 'Há pessoas com essa função.');
    if (l.length > 1) { await d.gravarFuncoes(l.filter((x) => x !== de)); await d.anotar(quem.email, 'usuario', '', `Função apagada: ${de}`); }
    return ir('/portal/usuarios?funcoes');
  }
  const nivel = lerNivel(limpo(f, 'nivel'));
  if (acao === 'convidar') {
    const email = limpo(f, 'email', 200).toLowerCase();
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return erro(400, 'Confira o e-mail.');
    if (!nivel || !l.includes(funcao)) return erro(400, 'Escolha a função e o nível.');
    if (donos(env).includes(email)) return erro(409, 'Esse e-mail já tem acesso.');
    const u = await d.convidar(email, nivel, funcao, quem.nome || quem.email);
    if (!u) return erro(409, 'Esse e-mail já está na lista de usuários.');
    await d.anotar(quem.email, 'usuario', u.id, `Convidou ${email}: ${funcao}, nível ${nivel}`);
    return ir(`/portal/usuarios?id=${u.id}${(await convidarPorEmail(env, u, quem)) ? '' : '&sem-email'}`);
  }
  const i = f.get('id'), u = ehId(i) ? await d.usuario(i) : null;
  if (!u) return erro(404, 'Usuário não encontrado.');
  const fixo = !!u.dono || u.id === quem.id, nome = u.nome || u.email;
  if (acao === 'reenviar') {
    const novo = u.estado === 'convidado' ? await d.renovarConvite(u.id) : null;
    if (novo) await d.anotar(quem.email, 'usuario', u.id, `Reenviou o convite de ${u.email}`);
    return novo ? ir(`/portal/usuarios?id=${u.id}${(await convidarPorEmail(env, novo, quem)) ? '' : '&sem-email'}`) : erro(400, 'Essa pessoa já criou o acesso.');
  }
  if (['bloquear', 'liberar', 'apagar'].includes(acao)) {
    if (fixo) return erro(403, 'Essa conta não pode ser bloqueada nem apagada aqui.');
    if (acao === 'apagar') {
      if (u.estado === 'ativo') return erro(400, 'Bloqueie a conta antes de apagar.');
      await d.apagarUsuario(u.id);
      await d.anotar(quem.email, 'usuario', '', u.estado === 'convidado' ? `Cancelou o convite de ${u.email}` : `Apagou a conta de ${nome}`);
      return ir('/portal/usuarios');
    }
    if (u.estado === 'convidado') return erro(400, 'Essa pessoa ainda não criou o acesso.');
    await d.gravarUsuario(u.id, { estado: acao === 'bloquear' ? 'bloqueado' : 'ativo' });
    await d.anotar(quem.email, 'usuario', u.id, `${acao === 'bloquear' ? 'Bloqueou' : 'Desbloqueou'} ${nome}`);
    return ir(`/portal/usuarios?id=${u.id}`);
  }
  if (acao !== 'salvar') return erro(400, 'Ação inválida.');
  const { c, ruim } = lerPessoa(f);
  if (ruim) return erro(400, ruim);
  const novo = fixo ? u.nivel : nivel ?? u.nivel;
  await d.gravarUsuario(u.id, { nome: limpo(f, 'nome', 120) || u.nome, cadastro: JSON.stringify(c), funcao: l.includes(funcao) ? funcao : u.funcao, nivel: novo });
  const m = limpo(f, 'matricula', 8);
  if (m && m !== u.matricula) { if (!(await d.trocarMatricula(u.id, m))) return erro(400, 'A matrícula tem o ano e quatro números, como 20260001.'); await d.anotar(quem.email, 'usuario', u.id, `Matrícula de ${nome}: ${u.matricula} para ${m}`); }
  await guardarFoto(d, u.id, f);
  await d.anotar(quem.email, 'usuario', u.id, novo !== u.nivel ? `Nível de ${nome}: ${u.nivel} para ${novo}` : `Editou o cadastro de ${nome}`);
  return ir(`/portal/usuarios?id=${u.id}`);
};

export const usuarios = async (busca: URLSearchParams, forma: URLSearchParams | null, env: Ambiente, quem: Quem) => {
  if (forma) return gravar(forma, env, quem);
  const d = dados(env);
  if (busca.has('convidar')) return telaConvidar(quem, await d.funcoes());
  if (busca.has('id')) { const i = busca.get('id'), u = ehId(i) ? await d.usuario(i) : null; return u ? telaUsuario(env, quem, u, busca) : erro(404, 'Usuário não encontrado.'); }
  const [todos, l] = await Promise.all([d.usuarios(), d.funcoes()]);
  if (busca.has('funcoes')) { const uso = new Map<string, number>(); for (const u of todos) uso.set(u.funcao, (uso.get(u.funcao) ?? 0) + 1); return telaFuncoes(quem, l, uso); }
  const em = (e: Usuario['estado']) => todos.filter((u) => u.estado === e);
  return pagina({ titulo: 'Usuários', quem, aqui: '/usuarios', corpo: `${topo('Usuários', `<a class="botao claro" data-janela href="/portal/usuarios?funcoes">Funções</a><a class="botao" data-janela href="/portal/usuarios?convidar">${icone('mais')}Convidar</a>`)}<div class="cifras">${cifra(em('ativo').length, 'ativos', '', 'equipe')}${cifra(em('convidado').length, 'convites em aberto', '', 'enviar')}${cifra(em('bloqueado').length, 'bloqueados', '', 'cadeado')}</div>
<div class="linha-filtros"><div class="chips" data-chips="tbody tr"><button type="button" aria-pressed="true" data-chip="">Todos ${todos.length}</button>${([1, 2, 3] as const).map((n) => `<button type="button" aria-pressed="false" data-chip="${n}">Nível ${n}</button>`).join('')}</div><label class="filtro">${icone('buscar')}<input type="search" data-filtra="tbody tr" placeholder="Filtrar" aria-label="Filtrar usuários"></label></div>
<section class="cartao sem-margem"><table class="tabela"><thead><tr><th>Pessoa</th><th>Matrícula</th><th>Função</th><th>Nível</th><th>Situação</th><th>Último acesso</th></tr></thead><tbody>${todos.map((u) => `<tr data-grupo="${u.nivel}" data-texto="${h([u.nome, u.email, u.funcao, u.matricula].join(' ').toLowerCase())}"><td class="dupla"><span class="eu">${avatar(u)}</span><a data-janela href="/portal/usuarios?id=${u.id}">${h(u.nome || u.email)}${u.nome ? `<small>${h(u.email)}</small>` : ''}</a></td><td data-r="Matrícula">${h(u.matricula)}</td><td data-r="Função">${h(u.funcao)}</td><td data-r="Nível">${u.nivel}. ${niveis[u.nivel][0]}</td><td data-r="Situação">${seloDe(u)}</td><td data-r="Último acesso">${u.entrou ? h(dia(new Date(Date.parse(u.entrou) - 10_800_000).toISOString().slice(0, 10), 'pt', 'medium')) : '-'}</td></tr>`).join('')}</tbody></table></section>` });
};
