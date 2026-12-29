#!/usr/bin/env bash
# Traz a versão nova da main. Só reinicia o banco se o código dele mudou; se a versão nova não responder, volta para a anterior.
set -euo pipefail
# Numa função: o arquivo pode ser trocado enquanto roda.
principal() {
source "$(dirname "$(readlink -f "$0")")/comum.sh"
exec 9>"$SEGREDOS/.atualiza.lock"; flock -n 9 || exit 0
cd "$CODIGO"
git fetch -q origin main
antes=$(git rev-parse HEAD); novo=$(git rev-parse origin/main)
[ "$antes" = "$novo" ] && exit 0
[ "$(cat "$SEGREDOS/.ruim" 2>/dev/null || true)" = "$novo" ] && exit 0
mudou=$(git diff --name-only "$antes" "$novo" -- servidor worker/banco.ts worker/fio.ts worker/fases.ts worker/projeto.ts)
git reset -q --hard "$novo"
[ -n "$mudou" ] || exit 0
subir() { instalar_pacotes && servidor/agendar.sh >/dev/null && pm2 restart indmeth-banco >/dev/null && saude; }
if subir; then echo "$(date -Is) banco atualizado para ${novo:0:7}"; else
  echo "$novo" > "$SEGREDOS/.ruim"; git reset -q --hard "$antes"; subir || true
  echo "$(date -Is) a versão ${novo:0:7} não respondeu; voltou para ${antes:0:7}"; exit 1
fi
}
principal; exit
