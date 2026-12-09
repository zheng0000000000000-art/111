"""Shared page template for readable document pages."""
import html, re
from bs4 import BeautifulSoup

CSS = r"""
:root{--bg:#0d1117;--panel:#161f2b;--panel-2:#1b2635;--line:#263244;--line-2:#33435a;--text:#e8edf4;--text-2:#a7b3c4;--text-3:#6d7b90;--accent:#4fd1b5;--accent-2:#f2b84b;--accent-dim:rgba(79,209,181,.12)}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:24px}
body{margin:0;background:var(--bg);color:var(--text);font-family:"Pretendard",-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;font-size:16px;line-height:1.75;-webkit-font-smoothing:antialiased;word-break:keep-all;overflow-wrap:break-word}
.wrap{max-width:1180px;margin:0 auto;padding:56px 28px 96px;display:grid;grid-template-columns:240px minmax(0,1fr);gap:56px}
nav.toc{position:sticky;top:28px;align-self:start;max-height:calc(100vh - 56px);overflow:auto;font-size:13.5px;line-height:1.5;padding-right:8px}
nav.toc .t{font-size:11.5px;letter-spacing:.14em;color:var(--text-3);font-weight:700;margin-bottom:12px}
nav.toc a{display:block;color:var(--text-2);text-decoration:none;padding:5px 10px;border-left:2px solid var(--line);}
nav.toc a:hover{color:var(--text);border-left-color:var(--line-2)}
nav.toc a.on{color:var(--accent);border-left-color:var(--accent)}
main{max-width:760px;min-width:0}
header.doc{margin-bottom:44px;padding-bottom:32px;border-bottom:1px solid var(--line)}
.eyebrow{font-size:12.5px;letter-spacing:.16em;color:var(--accent);font-weight:700;margin:0 0 14px}
h1{font-size:36px;line-height:1.3;margin:0 0 12px;letter-spacing:-.02em}
.sub{font-size:18px;color:var(--text-2);margin:0 0 18px}
.meta{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}
.meta li{font-size:13px;color:var(--text-2);background:var(--panel);border:1px solid var(--line);border-radius:999px;padding:3px 12px}
.scope{margin:22px 0 0;display:grid;grid-template-columns:auto 1fr;gap:6px 16px;font-size:14.5px;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px 20px}
.scope dt{color:var(--text-3);font-weight:600}.scope dd{margin:0;color:var(--text-2)}
h2{font-size:25px;line-height:1.4;margin:64px 0 18px;padding-top:6px;letter-spacing:-.01em}
h2 .n{color:var(--accent);margin-right:10px;font-variant-numeric:tabular-nums}
h3{font-size:19px;margin:38px 0 12px;color:var(--text)}
h4{font-size:16px;margin:26px 0 8px;color:var(--text-2)}
p{margin:0 0 14px}
strong{color:#fff;font-weight:700}
em{font-style:normal;color:var(--accent-2)}
a{color:var(--accent)}
ul,ol{margin:0 0 16px;padding-left:22px}
li{margin:3px 0}
li::marker{color:var(--text-3)}
li>p{margin:0}
ul.cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:2px 18px}
ul.cols li{margin:2px 0}
hr{display:none}
code{font-family:"JetBrains Mono",ui-monospace,Menlo,Consolas,monospace;font-size:.88em;background:var(--panel-2);border:1px solid var(--line);border-radius:6px;padding:1px 6px;color:var(--accent-2)}
pre{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:14px 18px;overflow:auto;font-size:14px;line-height:1.6}
pre code{background:none;border:0;padding:0;color:var(--text)}
blockquote{margin:0 0 18px;padding:14px 20px;border-left:3px solid var(--line-2);background:var(--panel);border-radius:0 10px 10px 0;color:var(--text-2)}
blockquote p:last-child{margin:0}
.callout{margin:20px 0 22px;padding:16px 22px;border:1px solid rgba(242,184,75,.35);background:rgba(242,184,75,.07);border-radius:12px;color:var(--text)}
.callout p{margin:0 0 4px}.callout p:last-child{margin:0}
.callout em{color:inherit}
.tbl{overflow-x:auto;margin:16px 0 22px;border:1px solid var(--line);border-radius:12px}
table{border-collapse:collapse;width:100%;font-size:14.5px;line-height:1.55}
th,td{padding:10px 14px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line)}
th{background:var(--panel-2);color:var(--text-2);font-weight:700;font-size:13.5px;white-space:nowrap}
th strong{color:inherit}
tr:last-child td{border-bottom:0}
td:first-child{color:var(--text);font-weight:600;white-space:nowrap}
td{color:var(--text-2)}
td.num,th.num{text-align:right;font-variant-numeric:tabular-nums}
figure{margin:22px 0 26px}
figure img{display:block;width:100%;height:auto;border-radius:12px;border:1px solid var(--line)}
figcaption{font-size:13px;color:var(--text-3);margin-top:8px}
/* diagrams */
.dg{margin:20px 0 26px;padding:22px;background:var(--panel);border:1px solid var(--line);border-radius:14px}
.flow{display:flex;flex-wrap:wrap;align-items:center;gap:8px 6px}
.s{background:var(--panel-2);border:1px solid var(--line-2);border-radius:10px;padding:8px 14px;font-weight:600;font-size:14.5px;line-height:1.35;text-align:center}
.s small{display:block;font-weight:400;color:var(--text-3);font-size:12.5px;margin-top:2px}
.s.hl{border-color:var(--accent);background:var(--accent-dim)}
.s.bad{border-color:#e5646e;color:#ffb3b8;background:rgba(229,100,110,.1)}
.s.mut{color:var(--text-3);border-style:dashed}
.a{color:var(--text-3);font-size:15px}
.flow.v{flex-direction:column;align-items:stretch;gap:0}
.flow.v .s{text-align:left}
.flow.v .a{text-align:center;line-height:1.6}
.flow-note{font-size:13px;color:var(--text-3);margin-top:14px}
.br{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.loop{color:var(--accent);font-size:13px;font-weight:600}
.slot{display:grid;grid-template-columns:repeat(3,56px);gap:8px;justify-content:start}
.slot div{height:56px;display:grid;place-items:center;background:var(--panel-2);border:1px solid var(--line-2);border-radius:10px;font-weight:700;font-size:18px}
.slot div.c{border-color:var(--accent);color:var(--accent)}
.row{display:flex;gap:28px;flex-wrap:wrap;align-items:flex-start}
.orders{display:grid;gap:10px;font-size:14px}
.orders b{color:var(--text-3);font-weight:600;display:inline-block;width:52px}
.minis{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0 22px}
.mini{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 16px;min-width:150px}
.mini .nm{font-weight:700;margin-bottom:4px}
.mini .k{font-size:13px;color:var(--text-3)}
.tag{display:inline-block;font-size:12.5px;padding:1px 9px;border-radius:999px;background:var(--accent-dim);color:var(--accent);margin:4px 4px 0 0;font-weight:600}
.formula{margin:14px 0 20px;padding:14px 20px;background:var(--panel);border:1px solid var(--line);border-radius:12px;font-size:16px;font-weight:600}
.formula .l{color:var(--text-3);font-size:13px;font-weight:600;display:block;margin-bottom:2px}
.formula .op{color:var(--accent);padding:0 4px}
.vs{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:14px 0 20px}
.vs .s{background:var(--panel);border:1px solid var(--line-2);border-radius:10px;padding:8px 16px;font-weight:600}
.vs i{font-style:normal;color:var(--accent-2);font-weight:700;font-size:13px}
.sys svg{display:block;width:100%;height:auto;max-width:620px}
.foot{margin-top:72px;padding-top:20px;border-top:1px solid var(--line);font-size:13px;color:var(--text-3)}
@media (max-width:980px){.wrap{grid-template-columns:1fr;gap:0;padding:36px 20px 72px}nav.toc{display:none}}
@media (max-width:600px){body{font-size:15.5px}h1{font-size:28px}h2{font-size:21px;margin-top:48px}.dg{padding:16px}.wrap{padding:28px 16px 64px}th,td{padding:8px 10px}td:first-child{white-space:normal}ul.cols{grid-template-columns:repeat(auto-fill,minmax(140px,1fr))}}
"""

JS = r"""
(()=>{const links=[...document.querySelectorAll('nav.toc a')];const map=new Map(links.map(a=>[a.getAttribute('href').slice(1),a]));
const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){links.forEach(l=>l.classList.remove('on'));const a=map.get(e.target.id);if(a){a.classList.add('on');a.scrollIntoView({block:'nearest'});}}})},{rootMargin:'0px 0px -75% 0px'});
document.querySelectorAll('main h2[id]').forEach(h=>io.observe(h));})();
"""

def tidy(body_html):
    """Common post-processing on body html: wrap tables, number h2, ensure ids."""
    soup = BeautifulSoup(body_html, "html.parser")
    for t in soup.find_all("table"):
        if t.parent and "tbl" in (t.parent.get("class") or []):
            continue
        for c in t.find_all("colgroup"):
            c.decompose()
        w = soup.new_tag("div", attrs={"class": "tbl"})
        t.wrap(w)
        # right-align a column only when nearly all of its body cells are numbers
        rows = [tr.find_all(["td", "th"]) for tr in t.find_all("tr")]
        body = [r for r in rows if r and r[0].name == "td"]
        ncol = max((len(r) for r in rows), default=0)
        isnum = lambda x: bool(re.fullmatch(r"[\d,.~₩%+\-]+\s*(원|장|건)?(\s*이상)?", x))
        for c in range(1, ncol):
            vals = [r[c].get_text(strip=True) for r in body if len(r) > c]
            if vals and sum(isnum(v) for v in vals) >= 0.8 * len(vals):
                for r in rows:
                    if len(r) > c:
                        r[c]["class"] = (r[c].get("class") or []) + ["num"]
    for ul in soup.find_all("ul"):
        items = ul.find_all("li", recursive=False)
        if len(items) >= 4 and all(len(li.get_text(strip=True)) <= 20 and not li.find(["ul","ol"]) for li in items):
            ul["class"] = (ul.get("class") or []) + ["cols"]
    for i, h in enumerate(soup.find_all("h2")):
        txt = h.get_text(" ", strip=True)
        m = re.match(r"^(\d+)\.\s*(.*)$", txt)
        if m:
            h.clear()
            n = soup.new_tag("span", attrs={"class": "n"}); n.string = m.group(1).zfill(2)
            h.append(n); h.append(m.group(2))
        hid = f"s{i+1}"
        h["id"] = hid
    for h in soup.find_all(["h3", "h4"]):
        if h.has_attr("id"):
            del h["id"]
    return str(soup)

def toc_from(body_html):
    soup = BeautifulSoup(body_html, "html.parser")
    out = []
    for h in soup.find_all("h2"):
        n = h.find("span", class_="n")
        label = h.get_text(" ", strip=True)
        if n:
            label = n.get_text() + " · " + label[len(n.get_text()):].strip()
        out.append(f'<a href="#{h["id"]}">{html.escape(label)}</a>')
    return "\n".join(out)

def page(title, eyebrow, h1, sub, meta, body_html, scope=None, foot=""):
    body_html = tidy(body_html)
    toc = toc_from(body_html)
    meta_html = "".join(f"<li>{html.escape(m)}</li>" for m in meta)
    scope_html = ""
    if scope:
        scope_html = '<dl class="scope">' + "".join(
            f"<dt>{html.escape(k)}</dt><dd>{html.escape(v)}</dd>" for k, v in scope) + "</dl>"
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard.min.css">
<style>{CSS}</style>
</head>
<body>
<div class="wrap">
<nav class="toc" aria-label="목차"><div class="t">CONTENTS</div>
{toc}
</nav>
<main>
<header class="doc">
<p class="eyebrow">{html.escape(eyebrow)}</p>
<h1>{html.escape(h1)}</h1>
{f'<p class="sub">{html.escape(sub)}</p>' if sub else ''}
<ul class="meta">{meta_html}</ul>
{scope_html}
</header>
{body_html}
<div class="foot">{foot}</div>
</main>
</div>
<script>{JS}</script>
</body>
</html>
"""
