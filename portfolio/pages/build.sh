#!/usr/bin/env bash
# 포트폴리오와 하위 아티팩트를 GitHub Pages용 폴더 하나로 모은다.
# 사용: portfolio/pages/build.sh <아티팩트 내려받은 폴더> <isekai 폴더> <출력 폴더>
set -euo pipefail
A="$1"; ISEKAI="$2"; OUT="$3"
P="$(cd "$(dirname "$0")/.." && pwd)"
rm -rf "$OUT"; mkdir -p "$OUT"
cp "$P/site/index.html" "$OUT/index.html"; cp -r "$P/site/assets" "$OUT/assets"
put(){ mkdir -p "$OUT/$1"; cp -r "$2"/. "$OUT/$1/"; }
put anime      "$P/archive/anime";  rm -rf "$OUT/anime/_build"
put highnoon   "$P/highnoon-proto"
put jakjeon    "$P/readable/jakjeon"
put card       "$P/readable/card"
put marketing  "$P/readable/marketing"
put auction    "$P/readable/auction"
put trace      "$A/f354d165-89a0-44f1-9244-335b8c1df398"
put greybox    "$A/9a67c428-83c6-4edd-8aa1-1b06af6da355"
put lab        "$A/5c3bbde6-ad24-44d1-a7f0-a874ecd81493"
put party-calc "$A/6554f794-001d-4772-83d8-20c7c7fc6dc8"
put isekai     "$ISEKAI"
touch "$OUT/.nojekyll"
# claude.ai 아티팩트 링크를 사이트 안 경로로 바꾼다
python3 - "$OUT" <<'PY'
import sys, pathlib
out = pathlib.Path(sys.argv[1])
MAP = {
 "MYpE6BfbhS5cpxVrXepU8d":"anime/", "YDazERiGjqLWcCwii6NAiG":"highnoon/",
 "D5i7cyzfPnGYTVcfL1aprQ":"jakjeon/", "5pqWzJYen714qQE9Z8X3QF":"card/",
 "DfDC535cVP7JUrxmTdgmLn":"marketing/", "MevFim8KK1avccKgBGznAY":"auction/",
 "X3m69KzwuzR6um4vovm33m":"trace/", "L4s9AoUddm2eTsGzVNCJ3v":"greybox/",
 "CPaqd5tcYk4uHVjmd7xdJr":"lab/", "DWkP3CP1mEZXSPW76D1w6o":"party-calc/",
 "WVPRyjKfb78dhGjnh7FEPf":"isekai/",
}
for f in out.rglob("*.html"):
    depth = len(f.relative_to(out).parts) - 1
    pre = "../" * depth
    s = f.read_text(encoding="utf-8"); t = s
    for k, v in MAP.items():
        t = t.replace("https://claude.ai/artifact/" + k, pre + v)
    if t != s: f.write_text(t, encoding="utf-8"); print("링크 변경:", f.relative_to(out))
left = sorted({l for f in out.rglob("*.html") for l in __import__("re").findall(r"https://claude\.ai/artifact/\w+", f.read_text(encoding="utf-8"))})
print("남은 claude.ai 링크:", left)
PY
