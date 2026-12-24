#!/bin/bash
cd "$(dirname "$0")" || exit 1
PORT=8765
while lsof -PiTCP:"$PORT" -sTCP:LISTEN -t >/dev/null 2>&1; do
  PORT=$((PORT + 1))
done
python3 -m http.server "$PORT" --bind 127.0.0.1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null' EXIT INT TERM
sleep 1
open "http://127.0.0.1:$PORT/"
wait "$SERVER_PID"
