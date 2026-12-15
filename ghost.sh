#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
unit=wifi-ghost.service
case "${1:-estado}" in
    iniciar|reiniciar)
        if [[ ! -e dist/index.html ]]; then npm ci && npm run build; fi
        if systemctl --user is-active --quiet "$unit"; then
            if [[ "$1" = reiniciar ]]; then systemctl --user restart "$unit"; fi
        else
            systemd-run --user --collect --unit="$unit" --working-directory="$PWD" \
                --property=UMask=0077 /usr/bin/python3 "$PWD/servidor.py"
        fi
        for i in {1..25}; do
            if curl -fs http://127.0.0.1:8767/ | grep -q 'Wi-Fi Ghost'; then echo 'http://127.0.0.1:8767/'; exit 0; fi
            sleep 0.2
        done
        echo "Consulte ./ghost.sh logs" >&2; exit 1 ;;
    parar) systemctl --user stop "$unit" ;;
    estado) systemctl --user --no-pager status "$unit" ;;
    logs) journalctl --user -u "$unit" -n 30 --no-pager ;;
    *) echo "Uso: $0 iniciar|parar|reiniciar|estado|logs" >&2; exit 2 ;;
esac
