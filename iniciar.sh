#!/usr/bin/env bash
# Museo Virtual UNI - arranque en macOS / Linux:  bash iniciar.sh
set -e
cd "$(dirname "$0")"
[ -d .venv ] || python3 -m venv .venv
source .venv/bin/activate
python -m pip install -q -r requirements.txt
echo "Museo Virtual UNI en http://localhost:5050  (Ctrl+C para cerrar)"
( sleep 2; (xdg-open http://localhost:5050 || open http://localhost:5050) >/dev/null 2>&1 ) &
python main.py
