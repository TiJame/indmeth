#!/usr/bin/env bash
# Banco da IndMeth no servidor: cria o Postgres, sobe o serviço e agenda a cópia. Pode rodar de novo sem estragar nada.
set -euo pipefail
source "$(dirname "$(readlink -f "$0")")/comum.sh"
PORTA="${PORTA:-3124}"
for c in node npm pm2 psql pg_dump git openssl flock curl; do command -v "$c" >/dev/null || { echo "Falta instalar: $c"; exit 1; }; done
node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=18)?0:1)' || { echo "Precisa do Node 22.18 ou mais novo (aqui: $(node -v))"; exit 1; }

umask 077; mkdir -p "$SEGREDOS"
if [ ! -f "$ARQ" ]; then
  if ss -ltn | grep -q ":$PORTA "; then echo "A porta $PORTA já está em uso. Rode de novo com PORTA=outro número"; exit 1; fi
  senha=$(openssl rand -hex 24)
  if sudo -u postgres psql -Atc "select 1 from pg_roles where rolname='indmeth'" | grep -q 1; then
    sudo -u postgres psql -q -v ON_ERROR_STOP=1 <<<"ALTER ROLE indmeth LOGIN PASSWORD '$senha'"
  else
    sudo -u postgres psql -q -v ON_ERROR_STOP=1 <<<"CREATE ROLE indmeth LOGIN PASSWORD '$senha'"
  fi
  sudo -u postgres psql -Atc "select 1 from pg_database where datname='indmeth'" | grep -q 1 || sudo -u postgres createdb -O indmeth indmeth
  printf 'DATABASE_URL=postgresql://indmeth:%s@127.0.0.1:%s/indmeth\nBANCO_SENHA=%s\nPORT=%s\nNEON_URL=\n' "$senha" "$(sudo -u postgres psql -Atc 'show port')" "$(openssl rand -hex 32)" "$PORTA" > "$ARQ"
  echo "Banco criado e senhas guardadas em $ARQ"
fi

cd "$CODIGO/servidor" && npm ci --omit=dev --silent
if pm2 describe indmeth-banco >/dev/null 2>&1; then pm2 delete indmeth-banco >/dev/null; fi
pm2 start "$(command -v node)" --name indmeth-banco --cwd "$CODIGO" --interpreter none -- --env-file="$ARQ" servidor/banco.ts >/dev/null
saude || { echo "O serviço não respondeu. Veja: pm2 logs indmeth-banco"; exit 1; }
pm2 save >/dev/null

# Cópia no Neon de hora em hora (minuto 47) e atualização do código a cada 2 minutos.
{ crontab -l 2>/dev/null | grep -v indmeth-src || true
  echo "47 * * * * PATH=$PATH $CODIGO/servidor/copiar-neon.sh >> $SEGREDOS/copia.log 2>&1"
  echo "*/2 * * * * PATH=$PATH $CODIGO/servidor/atualizar.sh >> $SEGREDOS/atualiza.log 2>&1"; } | crontab -
echo "Pronto: indmeth-banco responde na porta $(ler PORT)."
