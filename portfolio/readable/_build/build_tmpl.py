import os, sys, subprocess, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tpl import page
D = os.path.dirname(os.path.abspath(__file__))
md = open(os.path.join(D, "tmpl/guide.md")).read()
md = re.sub(r"([^\n])\n(- |\d+\. )", r"\1\n\n\2", md)
body = subprocess.run(["pandoc", "-f", "markdown-auto_identifiers", "-t", "html5", "--shift-heading-level-by=1", "--wrap=none"],
                      input=md, capture_output=True, text=True, check=True).stdout
body = re.sub(r"(\d{4}-\d{2}-\d{2})", r'<span style="white-space:nowrap">\1</span>', body)
body = body.replace("<blockquote>", '<div class="callout">').replace("</blockquote>", "</div>")
out = page("시스템 기획서 구성 템플릿", "TEMPLATE · SYSTEM DESIGN DOC", "시스템 기획서 구성 템플릿",
           "무엇을, 어떤 순서로 쓰는가. 장마다 쓰는 법과 실제 기획서에서 가져온 예를 붙였다.",
           ["시스템 하나에 문서 하나", "예시 출처: 미지의 경매장 · 작전주식회사", "최재혁"], body)
os.makedirs(os.path.join(D, "out/tmpl"), exist_ok=True)
open(os.path.join(D, "out/tmpl/index.html"), "w").write(out)
print("ok", len(out))
