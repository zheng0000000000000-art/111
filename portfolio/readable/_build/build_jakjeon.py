import re, subprocess, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from tpl import page
from themes import apply_theme

D = os.path.dirname(__file__)
s = open(f"{D}/src/jakjeon-clean.md", encoding="utf-8").read()

# title line + scope blockquote -> header
s = s.split("\n", 1)[1]
s = re.sub(r"^\s*> 문서 목적:.*?\n\n---\n", "", s, count=1, flags=re.S)

# relative links -> plain text
s = s.replace("[시장 시스템](02_시장_시스템.md)을 따른다", "「시장 시스템」 문서를 따른다")
s = s.replace("[뉴스 초안](../data/news_events_draft.xlsx)은", "뉴스 초안 엑셀은")

def S(t, cls="", small=""):
    sm = f"<small>{small}</small>" if small else ""
    return f'<div class="s {cls}">{t}{sm}</div>'
A = '<span class="a">→</span>'
AV = '<span class="a">↓</span>'

def hflow(items, loop=None):
    parts = []
    for i, it in enumerate(items):
        if i: parts.append(A)
        parts.append(it)
    if loop: parts.append(f'<span class="loop">{loop}</span>')
    return '<div class="flow">' + "".join(parts) + "</div>"

def vflow(items):
    parts = []
    for i, it in enumerate(items):
        if i: parts.append(AV)
        parts.append(it)
    return '<div class="flow v">' + "".join(parts) + "</div>"

def mini(name, rows, tags):
    r = "".join(f'<div class="k">{x}</div>' for x in rows)
    t = "".join(f'<span class="tag">{x}</span>' for x in tags)
    return f'<div class="mini"><div class="nm">{name}</div>{r}<div>{t}</div></div>'

SYS_SVG = """<svg viewBox="0 0 620 250" role="img" aria-label="시장은 포트폴리오에, 포트폴리오는 덱에 영향을 준다. 조직은 포트폴리오와 덱에 영향을 준다.">
<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#6d7b90"/></marker>
<marker id="ag" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#4fd1b5"/></marker></defs>
<g font-family="Pretendard, sans-serif" text-anchor="middle">
<rect x="330" y="8" width="150" height="58" rx="10" fill="#1b2635" stroke="#33435a"/><text x="405" y="34" fill="#e8edf4" font-size="16" font-weight="700">시장</text><text x="405" y="54" fill="#6d7b90" font-size="12.5">외부 변수</text>
<rect x="330" y="96" width="150" height="58" rx="10" fill="#1b2635" stroke="#33435a"/><text x="405" y="122" fill="#e8edf4" font-size="16" font-weight="700">포트폴리오</text><text x="405" y="142" fill="#6d7b90" font-size="12.5">자본 배치</text>
<rect x="330" y="184" width="150" height="58" rx="10" fill="#1b2635" stroke="#33435a"/><text x="405" y="210" fill="#e8edf4" font-size="16" font-weight="700">덱</text><text x="405" y="230" fill="#6d7b90" font-size="12.5">확률 · 연쇄</text>
<rect x="60" y="96" width="150" height="58" rx="10" fill="rgba(79,209,181,.12)" stroke="#4fd1b5"/><text x="135" y="122" fill="#4fd1b5" font-size="16" font-weight="700">조직</text><text x="135" y="142" fill="#a7b3c4" font-size="12.5">증폭 · 변형</text>
<line x1="405" y1="66" x2="405" y2="94" stroke="#6d7b90" stroke-width="1.6" marker-end="url(#ar)"/>
<line x1="405" y1="154" x2="405" y2="182" stroke="#6d7b90" stroke-width="1.6" marker-end="url(#ar)"/>
<line x1="210" y1="125" x2="328" y2="125" stroke="#4fd1b5" stroke-width="1.6" marker-end="url(#ag)"/>
<path d="M135 154 V213 H328" fill="none" stroke="#4fd1b5" stroke-width="1.6" marker-end="url(#ag)"/>
<path d="M135 96 V37 H328" fill="none" stroke="#4fd1b5" stroke-width="1.6" stroke-dasharray="4 4" marker-end="url(#ag)"/>
<text x="250" y="29" fill="#6d7b90" font-size="11.5">시장 이벤트 강화</text>
</g></svg>"""

blocks = {
 0: '<div class="dg">' + '<div class="br">' + S("타이틀") + A + S("설정", "mut") + '</div>'
    + '<div style="height:14px"></div>'
    + hflow([S("준비 페이즈"), S("구매 페이즈"), S("슬롯 페이즈"), S("정산 페이즈"), S("성장 페이즈")], "↺ 다음 주 준비 페이즈로")
    + '<div style="height:12px"></div><div class="br"><span class="flow-note" style="margin:0">정산 페이즈에서</span>'
    + S("현금 &lt; 0", "") + A + S("GAME OVER", "bad") + "</div>"
    + '<p class="flow-note">타이틀에서 설정으로 갈 수 있고, 새 게임은 준비 페이즈부터 시작한다.</p></div>',
 1: '<div class="dg">' + hflow([S("시장 확인"), S("포지션 구성"), S("슬롯 실행", "hl"), S("수익 정산"), S("상납"), S("덱 · 조직 성장"), S("다음 주")]) + "</div>",
 2: '<div class="dg sys">' + SYS_SVG + "</div>",
 3: '<div class="minis">' + mini("A전자", [], ["기술", "산업재"]) + mini("B바이오", [], ["헬스케어", "기술"]) + mini("C금융", [], ["금융", "경기소비재"]) + "</div>",
 4: '<div class="formula"><span class="l">LONG 손익</span>(청산가격 <span class="op">−</span> 진입가격) <span class="op">×</span> 수량</div>',
 5: '<div class="formula"><span class="l">SHORT 손익</span>(진입가격 <span class="op">−</span> 청산가격) <span class="op">×</span> 수량</div>',
 6: '<div class="minis">' + mini("찌라시", ["종류: 가격"], ["언론", "불법"]) + mini("차명계좌", ["종류: 수량"], ["금융", "불법"]) + mini("자금세탁", ["종류: 수익"], ["회계", "불법"]) + "</div>",
 7: "", 8: "",
 9: '<div class="formula"><span class="tag" style="margin:0 8px 0 0">기술</span>가격 <span class="op">+20</span></div>',
 10: '<div class="dg"><div class="row"><div class="slot">' + "".join(
        f'<div class="{"c" if x=="E" else ""}">{x}</div>' for x in "ABCDEFGHI") + '</div>'
     '</div></div>',
 11: '<div class="formula" style="font-weight:500">A → B → C &nbsp;·&nbsp; D → E → F &nbsp;·&nbsp; G → H → I</div>',
 12: '<div class="formula" style="font-weight:500">A → D → G &nbsp;·&nbsp; B → E → H &nbsp;·&nbsp; C → F → I</div>',
 13: '<div class="formula" style="font-weight:500">A → E → I &nbsp;·&nbsp; G → E → C</div>',
 14: '<div class="dg">' + vflow([S("룰 변경 효과 선처리", "hl"), S("슬롯 기본 판정", small="가로 → 세로 → 대각선"), S("연쇄 / 재발동 처리"), S("최종 수치 확정"), S("포트폴리오 정산")]) + "</div>",
 15: '<div class="minis">' + mini("A", ["오른쪽 심볼 효과 발동"], []) + mini("B", ["왼쪽 심볼 효과 발동"], []) + "</div>",
 16: '<div class="vs"><div class="s">다음 주 투자금 확보</div><i>vs</i><div class="s">덱 성장</div><i>vs</i><div class="s">조직 성장</div></div>',
 17: '<div class="formula">보유 현금 <span class="op">+</span> 이번 주 실현수익 <span class="op">−</span> 상납금 <span class="op">=</span> 정산 후 현금</div>',
 18: '<div class="dg">' + hflow([S(x) for x in ["사원", "대리", "과장", "차장", "부장", "실장"]]) + "</div>",
 19: '<div class="dg">' + vflow([S("준비 페이즈", small="시장 · 상납 · 상태 확인"), S("구매 페이즈", small="LONG / SHORT 포지션"),
        S("슬롯 페이즈", "hl", "룰 확정 → 3×3 판정 → 연쇄 → 시장 영향"), S("정산 페이즈", small="청산 → 손익 → 상납")])
     + '<div class="flow v"><span class="a">↓</span></div><div class="br" style="align-items:stretch">'
     + '<div style="flex:1;min-width:180px">' + S("성장 페이즈", small="카드 / 조직원 구매") + '<p class="flow-note" style="margin-top:6px">생존 → 다음 주 준비 페이즈로 ↺</p></div>'
     + '<div>' + S("GAME OVER", "bad", "현금 &lt; 0") + "</div></div></div>",
}

# pandoc needs a blank line before a list that follows a paragraph line
s = re.sub(r"(?m)^((?!\s*[-*] |\s*\d+\. |\s*$|#|>).+)\n(?=\s*(?:- |\d+\. ))", r"\1\n\n", s)
k = [0]
def rep(m):
    i = k[0]; k[0] += 1
    return f"\n\nZZBLOCK{i}ZZ\n\n"
s = re.sub(r"```text\s*\n.*?```", rep, s, flags=re.S)

html_body = subprocess.run(["pandoc", "-f", "markdown-auto_identifiers", "-t", "html5", "--shift-heading-level-by=1", "--wrap=none"],
                           input=s, capture_output=True, text=True, check=True).stdout
for i, b in blocks.items():
    html_body = html_body.replace(f"<p>ZZBLOCK{i}ZZ</p>", b)
assert "ZZBLOCK" not in html_body, re.findall(r"ZZBLOCK\d+", html_body)

out = page(
    title="작전주식회사 · 전체 게임 기획서",
    eyebrow="작전주식회사 · 덱빌딩 주식 로그라이크",
    h1="전체 게임 기획서",
    sub="시장을 읽고, LONG/SHORT를 잡고, 3×3 슬롯으로 시장을 움직여 상납금을 버틴다.",
    meta=["최재혁", "2026.09", "개인 프로젝트 · Unity"],
    scope=[("목적", "전체 구조 정리 (팀 내부 공유용)"), ("범위", "전체 기획 · 코어 시스템 · 화면 흐름 · 데이터 구조"),
           ("비범위", "카드 개별 수치 · 종목별 밸런스 · 이벤트 세부 수치 · UI 상세 스펙")],
    body_html=html_body,
    foot="2026-09-14 기준 정리본. 시험값과 미정 항목은 본문에 표시했다.",
)
os.makedirs(f"{D}/out/jakjeon", exist_ok=True)
out = apply_theme(out, "noir-navy-red")
open(f"{D}/out/jakjeon/index.html", "w", encoding="utf-8").write(out)
print("ok", len(out))
