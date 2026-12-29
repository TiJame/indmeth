# IndMeth

Site-vitrine em PT e EN e, depois, os produtos. Leia `PROJECT_STATUS.md` primeiro; `docs/DESIGN.md` antes de mexer em qualquer tela; `docs/MARCA.md` e `docs/ARQUITETURA.md` conforme a tarefa. Documentos internos ficam em `privado/` (fora do git enquanto o repositório for público).

## Regras
- Respostas curtas, em português. Uma sprint só começa com a anterior aprovada.
- Nenhum dado pessoal de quem está por trás da empresa em página, metadado ou commit.
- Nunca inventar cliente, número, depoimento, preço ou texto jurídico.
- Todo texto existe em PT e EN na mesma entrega. No inglês, a logo usa o nome em uma cor.
- Animação nunca esconde conteúdo e respeita `prefers-reduced-motion`.
- O site é sempre claro: manter `color-scheme: only light` e as metas em `Pagina.astro`, para o modo escuro do aparelho não alterar as cores nem apagar a logo.
- Segredos só na Cloudflare e no `banco.env` do servidor. Mudança de banco e publicação em produção pedem aprovação.
- `npm run verificar` precisa passar antes de cada envio. Ao terminar, atualizar `PROJECT_STATUS.md`.
