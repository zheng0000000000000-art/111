#!/usr/bin/env bash
# src/ 조각을 합쳐 game.html(아티팩트용 본문)과 index.html(단독 실행용)을 만든다.
set -euo pipefail
cd "$(dirname "$0")"
{
  cat src/head.html
  echo "<style>"; cat src/style.css; echo "</style>"
  cat src/body.html
  echo "<script>"; cat src/data.js src/art.js src/sim.js src/run.js src/ui.js src/view.js; echo 'boot();'; echo "</script>"
} > game.html
{
  echo '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
  echo '</head><body>'
  cat game.html
  echo '</body></html>'
} > index.html
echo "built: $(wc -c < game.html) bytes"
