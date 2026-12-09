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

# ---- design pass: example labels, mobile cards, badges, checklist ----
from bs4 import BeautifulSoup
soup = BeautifulSoup(out, "html.parser")
EXTRA = """
.cap{font-size:13px;color:#6d7b90;margin:-14px 0 26px;line-height:1.5}
.ex-label{font-size:12px;font-weight:700;letter-spacing:.06em;color:#f2b84b;margin:22px 0 -8px}
.tbl.ex{border-color:rgba(242,184,75,.35);border-left:3px solid #f2b84b}
.tbl.ex th{background:#1f1c14;color:#f2b84b}
th.ex-col{color:#f2b84b}
td.ex-col{background:rgba(242,184,75,.05);border-left:1px solid rgba(242,184,75,.25);color:#e8edf4}
.callout .cap{display:block;font-size:12px;font-weight:700;letter-spacing:.06em;color:#f2b84b;margin:0 0 8px}
.ex-q{color:#f2b84b;font-style:normal}
.ex-q::before,.ex-q::after{content:none}
.st{display:inline-block;font-size:12.5px;font-weight:700;padding:1px 9px;border-radius:999px;white-space:nowrap}
.st.ok{background:rgba(79,209,181,.12);color:#4fd1b5}
.st.try{background:rgba(242,184,75,.12);color:#f2b84b}
.st.tbd{border:1px dashed #33435a;color:#6d7b90}
td small.stn{display:block;font-size:12px;color:#6d7b90;margin-top:4px}
th.bad{color:#e5646e} th.good{color:#4fd1b5}
td.bad{color:#6d7b90;text-decoration:line-through;text-decoration-color:rgba(229,100,110,.5)}
td.good{color:#e8edf4}
ul.check{list-style:none;padding-left:0}
ul.check li{padding:7px 0;border-bottom:1px solid #263244;margin:0}
ul.check li:last-child{border-bottom:0}
ul.check li p{margin:0}
ul.check label{display:flex;gap:10px;align-items:flex-start}
ul.check input[type=checkbox]{flex:none;margin:5px 0 0 0 !important}
.tbl.fixed td:first-child{white-space:normal}
.dg.ex{border-color:rgba(242,184,75,.35);border-left:3px solid #f2b84b}
ul.check input[type=checkbox]{appearance:none;-webkit-appearance:none;width:16px;height:16px;border:1.5px solid #33435a;border-radius:4px;background:#161f2b;vertical-align:-3px;margin:0 10px 0 0}
@media (max-width:600px){
 .flow.loop{flex-direction:column;align-items:stretch;gap:0}
 .flow.loop .a{text-align:center;transform:rotate(90deg);line-height:1.8}
 .tbl{border-radius:10px}
 .tbl table,.tbl tbody,.tbl tr,.tbl td{display:block;width:auto}
 .tbl thead,.tbl tr:first-child:has(th){display:none}
 .tbl tr{padding:10px 14px;border-bottom:1px solid #263244}
 .tbl tr:last-child{border-bottom:0}
 .tbl td{border:0 !important;padding:3px 0 !important;text-align:left !important;background:none !important}
 .tbl td::before{content:attr(data-label);display:block;font-size:11.5px;font-weight:700;letter-spacing:.04em;color:#6d7b90;margin-top:4px}
 .tbl.ex td::before,.tbl td.ex-col::before{color:#c9a352}
 .tbl td:first-child{font-weight:700}
 .tbl td.bad::before{display:inline-block;width:100%;text-decoration:none;color:#e5646e}
 .tbl td.good::before{color:#4fd1b5}
}
"""
st = soup.new_tag("style"); st.string = EXTRA; soup.head.append(st)
COLW = {("행동","플레이어","게임 반응","막히는 경우"):[10,32,30,28],
        ("결정","쟁점","검토한 대안","고른 이유"):[20,14,24,42]}
for w in soup.select("div.tbl"):
    t = w.table
    heads = [th.get_text(strip=True) for th in t.select("thead th")] or [th.get_text(strip=True) for th in t.find("tr").find_all("th")]
    for tr in t.find_all("tr"):
        for i, td in enumerate(tr.find_all("td")):
            if i < len(heads): td["data-label"] = heads[i]
    # mixed guide+example table: last column is 예
    if heads and heads[-1] == "예":
        for tr in t.find_all("tr"):
            cells = tr.find_all(["td","th"])
            if cells: cells[-1]["class"] = (cells[-1].get("class") or []) + ["ex-col"]
    if tuple(heads) in COLW:
        cg = soup.new_tag("colgroup")
        for pct in COLW[tuple(heads)]:
            cg.append(soup.new_tag("col", attrs={"style": f"width:{pct}%"}))
        t.insert(0, cg); t["style"] = "table-layout:fixed;width:100%"; w["class"] = w["class"] + ["fixed"]
    if heads[1:3] == ["나쁜 예","좋은 예"]:
        for tr in t.find_all("tr"):
            c = tr.find_all(["td","th"])
            c[1]["class"] = (c[1].get("class") or []) + ["bad"]; c[2]["class"] = (c[2].get("class") or []) + ["good"]
    if "상태" in heads:
        k = heads.index("상태")
        for tr in t.select("tbody tr"):
            td = tr.find_all("td")[k]; txt = td.get_text(strip=True)
            base = txt.split(" (")[0]; note = txt[len(base):].strip(" ()")
            cls = {"확정":"ok","시험값":"try","미정":"tbd"}.get(base)
            if cls:
                td.clear(); b = soup.new_tag("span", attrs={"class": f"st {cls}"}); b.string = base; td.append(b)
                if note:
                    sm = soup.new_tag("small", attrs={"class":"stn"}); sm.string = note; td.append(sm)
    # pure example table: caption follows and table has no 예 column
    nxt = w.find_next_sibling()
    if nxt is not None and nxt.name == "p" and "cap" in (nxt.get("class") or []) and heads and heads[-1] != "예":
        w["class"] = w["class"] + ["ex"]
        lab = soup.new_tag("div", attrs={"class": "ex-label"})
        txt = nxt.get_text(strip=True)
        lab.string = "예시 · " + txt[len("예: "):].split(". ")[0] if txt.startswith("예: ") else txt
        prev = w.find_previous_sibling()
        if prev is not None and "dg" in (prev.get("class") or []):
            prev["class"] = prev["class"] + ["ex"]; prev.insert_before(lab)
        else:
            w.insert_before(lab)
        rest = txt.split(". ", 1)[1] if ". " in txt else ""
        if rest: nxt.string = rest
        else: nxt.decompose()
# 1장 용어 예 label paragraph -> ex-label
for p in soup.find_all("p"):
    if p.get_text(strip=True).startswith("용어 칸의 예"):
        p.name = "div"; p["class"] = "ex-label"; p.string = "예시 · 미지의 경매장 용어"
        w = p.find_next_sibling("div")
        if w and "tbl" in w.get("class", []): w["class"] = w["class"] + ["ex"]
# callout caption to top
for c in soup.select(".callout"):
    cap = c.find(class_="cap")
    if cap:
        par = cap.parent if cap.parent.name == "p" and cap.parent.get_text(strip=True) == cap.get_text(strip=True) else cap
        cap.extract(); cap.string = cap.get_text().replace("예: ", "예시 · ", 1)
        if par is not cap: par.decompose()
        c.insert(0, cap)
for ul in soup.find_all("ul"):
    if ul.find("input", attrs={"type": "checkbox"}):
        ul["class"] = (ul.get("class") or []) + ["check"]
out = str(soup)
open(os.path.join(D, "out/tmpl/index.html"), "w").write(out)
print("design ok")
