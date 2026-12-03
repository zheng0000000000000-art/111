#!/usr/bin/env bash
# src/ 의 조각을 합쳐 index.html(단독 실행용)과 artifact.html(게시용 조각)을 만든다.
set -euo pipefail
cd "$(dirname "$0")"
frag() {
  echo '<title>몽글몽글 원정대</title>'
  echo '<meta name="claude:viewport-fit-sides" content="cover">'
  echo '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gowun+Dodum&family=Jua&display=swap">'
  echo '<style>'; cat src/style.css; echo '</style>'
  cat src/body.html
  echo '<script>'; echo '(()=>{"use strict";'; cat src/0*.js; echo '})();'; echo '</script>'
}
frag > artifact.html
{
  echo '<!doctype html><html lang="ko"><head><meta charset="utf-8">'
  echo '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">'
  echo '<style>body{margin:0}[hidden]{display:none!important}</style></head><body>'
  frag
  echo '</body></html>'
} > index.html
echo "built: $(wc -c < index.html) bytes"
