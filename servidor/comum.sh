# Lugares e leitura das variáveis. Nunca imprime senha.
CODIGO="${INDMETH_CODIGO:-$HOME/apps/indmeth-src}"
SEGREDOS="${INDMETH_SEGREDOS:-$HOME/apps/indmeth-env}"
ARQ="$SEGREDOS/banco.env"
ler() { [ -f "$ARQ" ] && sed -n "s/^$1=//p" "$ARQ" | head -1 || true; }
# Node só deste serviço, para não mexer no que os outros projetos usam.
NOSSO="${INDMETH_NODE:-$HOME/apps/indmeth-node}"
serve() { "$1" -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=18)?0:1)' 2>/dev/null; }
no() { if [ -x "$NOSSO/bin/node" ]; then echo "$NOSSO/bin/node"; else command -v node; fi; }
instalar_pacotes() { (cd "$CODIGO/servidor" && PATH="$(dirname "$(no)"):$PATH" npm ci --omit=dev --silent); }
baixar_node() {
  local base=https://nodejs.org/dist/latest-v22.x tmp nome arq
  case "$(uname -m)" in x86_64) arq=x64;; aarch64) arq=arm64;; *) echo "Processador não previsto: $(uname -m)"; return 1;; esac
  tmp=$(mktemp -d)
  curl -fsSL "$base/SHASUMS256.txt" -o "$tmp/somas"
  nome=$(grep -oE "node-v22[0-9.]+-linux-$arq\.tar\.xz" "$tmp/somas" | head -1)
  curl -fsSL "$base/$nome" -o "$tmp/$nome"
  (cd "$tmp" && grep " $nome\$" somas | sha256sum -c --quiet -) || { echo "O arquivo do Node veio diferente do oficial"; return 1; }
  mkdir -p "$NOSSO" && tar -xJf "$tmp/$nome" -C "$NOSSO" --strip-components=1
}
saude() { for _ in $(seq 1 20); do curl -fsS -m 3 "http://127.0.0.1:$(ler PORT)/saude" >/dev/null 2>&1 && return 0; sleep 1; done; return 1; }
