// Dados de quem usa o portal. Usado também no navegador.
export const cadastroNomes = { telefone: 'Celular', nascimento: 'Nascimento', cpf: 'CPF', cep: 'CEP', rua: 'Rua', numero: 'Número', complemento: 'Complemento', bairro: 'Bairro', cidade: 'Cidade', uf: 'Estado' } as const;
export type Cadastro = Partial<Record<keyof typeof cadastroNomes, string>>;
export const cpfCerto = (t: string) => {
  const n = t.replace(/\D/g, '');
  if (n.length !== 11 || /^(\d)\1+$/.test(n)) return false;
  const digito = (k: number) => { let s = 0; for (let i = 0; i < k; i++) s += +n[i] * (k + 1 - i); return ((s * 10) % 11) % 10; };
  return digito(9) === +n[9] && digito(10) === +n[10];
};
/** Devolve o motivo da recusa ou vazio. */
export const senhaRuim = (s: string, email = '') => (s.length < 10 ? 'A senha precisa de pelo menos 10 caracteres.' : s.length > 200 ? 'A senha está grande demais.' : new Set(s.toLowerCase()).size < 5 || /^(\d+|1234567890.*|qwertyuiop.*|senha.*|password.*|indmeth.*)$/i.test(s) ? 'Essa senha é fácil de adivinhar. Escolha outra.' : email && s.toLowerCase().includes(email.split('@')[0].toLowerCase()) && email.split('@')[0].length > 3 ? 'Não use seu e-mail na senha.' : '');
