# Banco no servidor próprio, com espelho no Neon

O site e as telas do portal continuam na Cloudflare. Os dados passam para o Postgres do servidor, em `banco.indmeth.com.br`, protegidos por uma senha que só a Cloudflare e o servidor conhecem. O Neon recebe uma cópia por dia, às 5h12 de Brasília (`servidor/agendar.sh`).

Se o servidor cair: o site segue no ar, o formulário de contato guarda na Cloudflare e entrega depois; o portal e os links de orçamento avisam que estão fora e voltam sozinhos.

## 1. No servidor
Precisa de Postgres 17, PM2 e git, já usados pelos outros projetos. Se o Node da máquina for anterior ao 22.18, o instalador baixa um só para este serviço, em `~/apps/indmeth-node`, sem mexer no dos outros.
```
git clone https://github.com/TiJame/indmeth.git ~/apps/indmeth-src
~/apps/indmeth-src/servidor/instalar.sh
```
Cria o banco `indmeth`, sobe `indmeth-banco` no PM2 (porta 3124, só dentro da máquina) e agenda a cópia e a atualização. Com a porta ocupada: `PORTA=3130 ~/apps/indmeth-src/servidor/instalar.sh`. As senhas ficam em `~/apps/indmeth-env/banco.env`; nunca copie esse arquivo para o git ou para uma conversa.

## 2. Endereço
1. No arquivo de configuração do cloudflared, acima da linha `http_status:404`:
```
  - hostname: banco.indmeth.com.br
    service: http://localhost:3124
```
2. `cloudflared tunnel list` mostra o ID do túnel. Na Cloudflare, em indmeth.com.br → DNS → Add record: tipo `CNAME`, nome `banco`, destino `ID-DO-TUNEL.cfargotunnel.com`, nuvem laranja ligada.
3. Reinicie o cloudflared e abra `https://banco.indmeth.com.br/saude`. Precisa mostrar `{"ok":true}`.

## 3. Ligar a Cloudflare ao servidor
Mostre a senha no servidor com `grep BANCO_SENHA ~/apps/indmeth-env/banco.env`. Na Cloudflare, em Workers → indmeth → Settings → Variables and Secrets, crie `BANCO_SENHA`, do tipo Secret, com o valor depois do sinal de igual. O endereço (`BANCO_URL`) já está em `wrangler.jsonc`: variável comum criada só no painel some na publicação seguinte.

## 4. Espelho no Neon
No Neon, projeto `indmeth-db` → Connect: desligue "Connection pooling" e copie o endereço. No servidor, cole depois de `NEON_URL=` em `~/apps/indmeth-env/banco.env`, sem aspas.

## 5. Mudar
Portal → Ajustes → Banco de dados. "Servidor próprio" precisa estar "Respondendo". Clique em **Mudar para o servidor**: ele copia tudo, confere a contagem de cada tabela e só então troca. Se algo falhar, nada muda. Depois rode `~/apps/indmeth-src/servidor/copiar-neon.sh` e confira a mensagem "cópia enviada ao Neon".

A cópia que ficou na Cloudflare serve de volta rápida ("Voltar para a Cloudflare" copia o que há no servidor). Após alguns dias estáveis, use "Apagar a cópia antiga".

## Dia a dia
- Registro: `pm2 logs indmeth-banco`, `~/apps/indmeth-env/copia.log` e `atualiza.log`.
- Código novo da `main` entra sozinho em até 2 minutos; se não responder, volta para o anterior.
- Recuperar pelo Neon: `pg_dump --no-owner --no-acl --clean --if-exists "NEON_URL" | psql "DATABASE_URL"`, com o `indmeth-banco` parado.

## Para quem programa
`worker/banco.ts` roda nos dois lugares: o SQL precisa valer em SQLite e Postgres. Testar nos dois: `node --test worker/portal.test.ts` e `PG_TESTE=postgres://... node --test --test-force-exit worker/portal.test.ts` (o banco de teste é apagado a cada teste). Tabela nova entra em `tabelas` e em `copiaveis`; coluna nova, em `novas`.
