import re, subprocess, os, sys, shutil
sys.path.insert(0, os.path.dirname(__file__))
from bs4 import BeautifulSoup, NavigableString
from tpl import page
from themes import apply_theme
from PIL import Image

D = os.path.dirname(__file__)

def pandoc_html(docx, media_dir):
    return subprocess.run(["pandoc", "-f", "docx", "-t", "html5", "--wrap=none", f"--extract-media={media_dir}", docx],
                          capture_output=True, text=True, check=True).stdout

def single_cell_tables_to_callouts(soup):
    for t in soup.find_all("table"):
        cells = t.find_all(["td", "th"])
        cols = t.find_all("col")
        if len(cells) == 1 or (len(cols) == 1) or (cells and all(len(tr.find_all(["td","th"])) == 1 for tr in t.find_all("tr"))):
            div = soup.new_tag("div", attrs={"class": "callout"})
            for c in cells:
                if not c.get_text(strip=True):
                    continue
                ps = c.find_all("p")
                if ps:
                    for p in ps:
                        div.append(p.extract())
                else:
                    p = soup.new_tag("p"); p.append(c.get_text(" ", strip=True)); div.append(p)
            for em in div.find_all("em"):
                em.unwrap()
            t.replace_with(div)

def bold_paras_to_headings(soup):
    for p in soup.find_all("p"):
        kids = [k for k in p.contents if not (isinstance(k, NavigableString) and not k.strip())]
        if len(kids) == 1 and getattr(kids[0], "name", None) == "strong":
            txt = p.get_text(" ", strip=True)
            if re.match(r"^\d+\.\s", txt):
                tag = "h2"
            else:
                tag = "h3"
            h = soup.new_tag(tag); h.string = txt
            p.replace_with(h)

def webp(src, dst, w=1400):
    im = Image.open(src).convert("RGB")
    if im.width > w:
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(dst, "WEBP", quality=82, method=6)

# ---------------- card design spec ----------------
def build_card():
    h = pandoc_html(f"{D}/src/card.docx", f"{D}/build/card-media")
    soup = BeautifulSoup(h, "html.parser")
    # drop cover: everything before the first "1. 문서 목적"
    first = None
    for p in soup.find_all("p"):
        if p.get_text(strip=True).startswith("1. 문서 목적"):
            first = p; break
    for el in list(first.find_all_previous()):
        if el.parent is soup or el.parent is None:
            el.decompose()
    for sib in list(first.previous_siblings):
        sib.extract()
    single_cell_tables_to_callouts(soup)
    bold_paras_to_headings(soup)
    # pipe-style tables with an empty header (single cell quote) already handled; drop empty thead rows
    for th in soup.find_all("thead"):
        if not th.get_text(strip=True):
            th.decompose()
    body = str(soup)
    out = page(
        title="HIGH NOON · 카드 설계 기준 기획서",
        eyebrow="HIGH NOON · 서부극 턴제 로그라이트 덱빌딩",
        h1="카드 설계 기준 기획서",
        sub="회피와 공격 사이, 매 턴의 선택",
        meta=["Card Design Specification · v1", "최재혁", "2026"],
        body_html=body,
        foot="원본: 카드_설계_기준_기획서_v1.docx (2026-05-30). 읽기 편하도록 웹 페이지로 옮겼고 내용은 바꾸지 않았다.",
    )
    os.makedirs(f"{D}/out/card", exist_ok=True)
    out = apply_theme(out, "sunset-duel")
    open(f"{D}/out/card/index.html", "w", encoding="utf-8").write(out)
    print("card ok", len(out))

# ---------------- marketing strategy ----------------
ALT = {
    "image1": "HIGH NOON 타이틀 화면",
    "image2": "HIGH NOON 핵심 전투 루프",
    "image3": "HIGH NOON 핵심 시스템 한눈에 보기",
    "image4": "HIGH NOON 시장 포지셔닝 맵",
    "image5": "HIGH NOON 마케팅 일정 타임라인",
    "image6": "HIGH NOON 마케팅 예산 비교",
    "image7": "HIGH NOON 출시 판단 플로우차트",
    "image8": "HIGH NOON 손익분기 판매량",
}

def build_marketing():
    md = f"{D}/build/mk-media"
    h = pandoc_html(f"{D}/src/marketing.docx", md)
    soup = BeautifulSoup(h, "html.parser")
    os.makedirs(f"{D}/out/marketing/img", exist_ok=True)
    # drop everything before the first h1 (cover table, info table, TOC)
    h1 = soup.find("h1")
    for sib in list(h1.previous_siblings):
        sib.extract()
    # images -> webp figures
    for img in soup.find_all("img"):
        src = img["src"]; base = os.path.splitext(os.path.basename(src))[0]
        webp(src, f"{D}/out/marketing/img/{base}.webp")
        fig = soup.new_tag("figure")
        ni = soup.new_tag("img", attrs={"src": f"img/{base}.webp", "alt": ALT.get(base, ""), "loading": "lazy"})
        fig.append(ni)
        parent = img.parent
        if parent.name in ("h2", "h1", "p"):
            rest = [c for c in parent.contents if c is not img]
            text = "".join(c if isinstance(c, NavigableString) else c.get_text() for c in rest).strip()
            parent.insert_before(fig)
            if text:
                p = soup.new_tag("p"); p.string = text
                parent.insert_before(p)
            parent.decompose()
        else:
            img.replace_with(fig)
    # table cells that contain headings -> plain text
    for t in soup.find_all("table"):
        for hh in t.find_all(["h1", "h2", "h3"]):
            hh.unwrap()
    # malformed h2: bullet runs, empty, heading+paragraph merged, paragraph-as-heading
    for h2 in soup.find_all("h2"):
        txt = h2.get_text(" ", strip=True)
        if not txt:
            h2.decompose(); continue
        if txt.startswith("•"):
            ul = soup.new_tag("ul")
            for it in [x.strip() for x in txt.split("•") if x.strip()]:
                li = soup.new_tag("li"); li.string = it; ul.append(li)
            h2.replace_with(ul); continue
        heads = ["7.2 포지셔닝 맵", "11.5 초기 판매 목표", "13.2 예산 산출표"]
        hd = next((x for x in heads if txt.startswith(x) and len(txt) > len(x) + 5), None)
        if hd:
            nh = soup.new_tag("h2"); nh.string = hd
            p = soup.new_tag("p"); p.string = txt[len(hd):].strip()
            h2.insert_before(nh); h2.insert_before(p); h2.decompose(); continue
        if not re.match(r"^\d+\.\d+", txt):
            p = soup.new_tag("p"); p.string = txt; h2.replace_with(p)
    # bold-only paragraph headings like "13.5 ..."
    for p in soup.find_all("p"):
        kids = [k for k in p.contents if not (isinstance(k, NavigableString) and not k.strip())]
        if len(kids) == 1 and getattr(kids[0], "name", None) == "strong" and re.match(r"^\d+\.\d+", p.get_text(strip=True)):
            nh = soup.new_tag("h2"); nh.string = p.get_text(strip=True); p.replace_with(nh)
    # shift: h2 -> h3, h1 -> h2
    for hh in soup.find_all("h2"): hh.name = "h3"
    for hh in soup.find_all("h1"): hh.name = "h2"
    for hh in soup.find_all(["h2", "h3"]):
        for a in ("id", "class"):
            if hh.has_attr(a): del hh[a]
    # backticks left as literal text -> code
    body = str(soup).replace("\\`", "`")
    body = re.sub(r"`([^`<]{1,40})`", r"<code>\1</code>", body)
    out = page(
        title="HIGH NOON · 마케팅 전략 기획서",
        eyebrow="HIGH NOON · 서부극 턴제 로그라이트 덱빌딩 RPG",
        h1="마케팅 전략 기획서",
        sub="PC / Steam Early Access 출시 전략 중심",
        meta=["최재혁", "2026-06-05", "V 0.9"],
        body_html=body,
        foot="원본: HIGH_NOON_마케팅_전략_기획서_초안_v9.docx. 읽기 편하도록 웹 페이지로 옮겼고 내용은 바꾸지 않았다.",
    )
    out = apply_theme(out, "sunset-duel")
    open(f"{D}/out/marketing/index.html", "w", encoding="utf-8").write(out)
    print("marketing ok", len(out))

if __name__ == "__main__":
    shutil.rmtree(f"{D}/build", ignore_errors=True); os.makedirs(f"{D}/build")
    build_card(); build_marketing()
