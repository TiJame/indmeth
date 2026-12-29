#!/usr/bin/env bash
# Espelho no Neon: uma vez por dia, o conteúdo de lá é trocado pelo do servidor. O Neon é só cópia; ninguém escreve nele.
set -euo pipefail
source "$(dirname "$(readlink -f "$0")")/comum.sh"
de=$(ler DATABASE_URL); para=$(ler NEON_URL)
[ -n "$para" ] || { echo "$(date -Is) falta NEON_URL em $ARQ"; exit 1; }
exec 9>"$SEGREDOS/.copia.lock"; flock -n 9 || exit 0
tmp=$(mktemp); trap 'rm -f "$tmp"' EXIT
pg_dump --no-owner --no-acl --clean --if-exists "$de" > "$tmp"
# Banco vazio não substitui uma cópia boa.
[ "$(psql "$de" -Atc 'select count(*) from usuarios' 2>/dev/null || echo 0)" -gt 0 ] || { echo "$(date -Is) banco ainda vazio, nada copiado"; exit 0; }
psql "$para" -q -v ON_ERROR_STOP=1 -1 -f "$tmp" >/dev/null
echo "$(date -Is) cópia enviada ao Neon ($(du -h "$tmp" | cut -f1))"
