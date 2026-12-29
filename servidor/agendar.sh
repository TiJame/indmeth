#!/usr/bin/env bash
# Agenda no cron: cópia no Neon todo dia às 5h12 de Brasília e código novo a cada 2 minutos. Só troca as linhas da IndMeth.
set -euo pipefail
source "$(dirname "$(readlink -f "$0")")/comum.sh"
# O relógio do servidor pode estar em outro fuso: converte. 5h12 fica longe das cópias dos outros projetos.
quando=$(date -d 'TZ="America/Sao_Paulo" 05:12' '+%-M %-H')
{ crontab -l 2>/dev/null | grep -v "$CODIGO/servidor/" || true
  echo "$quando * * * PATH=$PATH $CODIGO/servidor/copiar-neon.sh >> $SEGREDOS/copia.log 2>&1"
  echo "*/2 * * * * PATH=$PATH $CODIGO/servidor/atualizar.sh >> $SEGREDOS/atualiza.log 2>&1"; } | crontab -
echo "Cópia no Neon: todo dia às 5h12 de Brasília ($quando no relógio do servidor, minuto e hora)."
