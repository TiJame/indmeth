# Lugares e leitura das variáveis. Nunca imprime senha.
CODIGO="${INDMETH_CODIGO:-$HOME/apps/indmeth-src}"
SEGREDOS="${INDMETH_SEGREDOS:-$HOME/apps/indmeth-env}"
ARQ="$SEGREDOS/banco.env"
ler() { [ -f "$ARQ" ] && sed -n "s/^$1=//p" "$ARQ" | head -1 || true; }
saude() { for _ in $(seq 1 20); do curl -fsS -m 3 "http://127.0.0.1:$(ler PORT)/saude" >/dev/null 2>&1 && return 0; sleep 1; done; return 1; }
