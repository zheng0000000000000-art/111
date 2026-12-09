import json,collections,html
g=json.load(open('grouped.json'));s={o['id']:o for o in json.load(open('slim.json'))};sel=json.load(open('sel.json'))
# 사용자 확인: 바키(2018~) 시리즈는 봤고 그래플러 바키(2001)는 안 봤다. 아카이브는 둘을 한 시리즈로 묶으므로 직접 바로잡는다.
s[97888]=dict(id=97888,st='completed',ro='Baki',y=2018,f='ONA',ep=26,g=['Action','Sports'],p=0,c=None,u=None)
for r in g:
    if r['id']==287: r['st']='completed';r['src']=97888
d=[r for r in g if r['st']=='completed'];n=len(d)
W=sum(1 for r in g if r['st']=='watching');D=sum(1 for r in g if r['st']=='dropped')
raw=[o for o in s.values() if o['st']=='completed'];EP=sum(o['ep'] or 0 for o in raw)
KO={'Action':('액션','⚔️'),'Adventure':('모험','🧭'),'Comedy':('코미디','😄'),'Drama':('드라마','🎭'),'Fantasy':('판타지','✨'),'Horror':('공포','👻'),'Mystery':('미스터리','🔎'),'Romance':('로맨스','💗'),'Sci-Fi':('SF','🚀'),'Slice of Life':('일상','☕'),'Sports':('스포츠','🏆'),'Supernatural':('초자연','🌙'),'Thriller':('스릴러','⚡'),'Music':('음악','🎵'),'Psychological':('심리','🧠'),'Mecha':('메카','🤖')}
G=collections.Counter(x for r in d for x in (r['g'] or []) if x in KO).most_common()
Y=collections.Counter(s[r['src']]['y']//5*5 for r in d if s[r['src']]['y'])
F=collections.Counter(s[r['src']]['f'] for r in d)
pct=lambda a,b:round(a/b*100)
dec=Y[2010]+Y[2015]
watching=[r['nm'] for r in g if r['st']=='watching']
e=html.escape
genres=''.join(f'<div class="genre"{" data-rank=%d"%i if i<3 else ""}><span class="gi">{KO[k][1]}</span><span>{KO[k][0]}</span><strong>{v}</strong><small>{pct(v,n)}%</small></div>' for i,(k,v) in enumerate(G))
ymax=max(Y.values())
years=''.join(f'<div class="yr"><span class="yb" style="height:{max(2,round(Y[b]/ymax*100))}%"><em>{Y[b]}</em></span><small>{b}</small></div>' for b in range(1980,2030,5))
covers=''.join(f'<figure><img src="{r["file"]}" alt="" loading="lazy" width="300" height="430"><figcaption>{e(r["nm"])}<small>{r["y"]}</small></figcaption></figure>' for r in sel)
fmt=[('TV 시리즈',F['TV']+F['TV_SHORT']),('극장판',F['MOVIE']),('OVA·ONA·스페셜',F['OVA']+F['ONA']+F['SPECIAL'])]
fcol=['#a99aff','#70e3cc','#83b9f3']
fbar=''.join(f'<span style="width:{v/n*100:.2f}%;background:{c}"></span>' for (l,v),c in zip(fmt,fcol))
fleg=''.join(f'<span style="color:{c}">{l} {v}편 · {pct(v,n)}%</span>' for (l,v),c in zip(fmt,fcol))


M={'TV':24,'ONA':24,'OVA':28,'SPECIAL':24,'TV_SHORT':3,'MOVIE':105}
T=json.load(open('totals.json'));EP=T['ep'];hours=round(T['hours']/100)*100
root={r['src']:r['id'] for r in g};rn={r['id']:r['nm'] for r in g};rn_fix={'Chiikawa':'치이카와 (1화 1~2분)'}
EPS=collections.Counter()
for o in raw: EPS[root.get(o['id'],o['id'])]+=o['ep'] or 0
long5=[(rn_fix.get(rn[k],rn[k]),v) for k,v in EPS.most_common(5)]
YS=collections.Counter(o['y'] for o in raw if o['y']);peak=YS.most_common(2)
comp=pct(n,n+D)
def hbars(rows,mx,unit,sub=None):
    return ''.join(f'<div class="hb"><span class="hl">{e(l)}</span><span class="ht"><span style="width:{v/mx*100:.1f}%"></span></span><strong>{v:,}{unit}</strong>{f"<small>{sub(v)}</small>" if sub else ""}</div>' for l,v in rows)
genre_bars=hbars([(KO[k][0],v) for k,v in G[:10]],n,'편',lambda v:f'{pct(v,n)}%')
long_bars=hbars(long5,long5[0][1],'화')
fmt_big=''.join(f'<div><strong style="color:{c}">{v}<i>편</i></strong><small>{l} · {pct(v,n)}%</small></div>' for (l,v),c in zip(fmt,fcol))
nums=[(f'{comp}%','완주율',f'끝까지 본 작품 {n}편, 중도 하차 {D}편'),
(f'{pct(G[0][1],n)}%','코미디',f'완료작 {n}편 중 {G[0][1]}편이 코미디 장르'),
(f'{F["MOVIE"]}편','극장판',f'TV 시리즈 {F["TV"]+F["TV_SHORT"]}편과 함께 본 극장판'),
(f'{pct(dec,n)}%','2010년대 작품',f'2010~2019년 방영작 {dec}편'),
(f'{peak[0][1]}편','한 해 최다',(f'{peak[0][0]}년·{peak[1][0]}년 방영작을 각각 {peak[0][1]}편' if peak[0][1]==peak[1][1] else f'{peak[0][0]}년 방영작 {peak[0][1]}편 (다음은 {peak[1][0]}년 {peak[1][1]}편)')),
(f'{2026-1984}년','감상 범위','1984년 작품부터 2026년 신작까지')]
numcards=''.join(f'<div class="num"><strong>{a}</strong><span>{b}</span><small>{c}</small></div>' for a,b,c in nums)
page=f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>애니메이션 감상 결과</title><style>
:root{{color-scheme:dark;--bg:#10111a;--panel:#1c1e2b;--accent:#a99aff;--muted:#a7a9be;--teal:#4bcbb8;--line:#354c55}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:#f5f4ff;font:15px/1.6 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}}
main{{max-width:980px;margin:auto;padding:40px 18px 56px}}
.eyebrow{{color:var(--accent);letter-spacing:2px;font-size:12px;font-weight:600}}
.top-all{{display:inline-block;margin:-4px 0 4px;color:var(--accent);font-size:14px;text-decoration:none}}.top-all:hover{{text-decoration:underline}}
h1{{font-size:clamp(30px,5.4vw,50px);line-height:1.2;margin:10px 0 12px;letter-spacing:-1.5px;word-break:keep-all}}h1 b{{color:var(--accent)}}
.lead{{color:var(--muted);margin:0;max-width:640px;word-break:keep-all}}
h2{{font-size:19px;margin:44px 0 14px}}h2:after{{content:'';display:block;width:32px;height:2px;margin-top:8px;background:var(--accent)}}
.box{{border:1px solid var(--teal);border-radius:12px;background:linear-gradient(125deg,#1b2833,#203a42);box-shadow:0 5px 22px #0003}}
.strip{{display:grid;grid-template-columns:repeat(4,1fr);text-align:center;padding:20px 4px;margin-top:28px}}
.strip>div+div{{border-left:1px solid var(--line)}}.strip strong{{display:block;font-size:clamp(26px,4.4vw,38px);color:var(--accent);line-height:1.15;font-variant-numeric:tabular-nums}}.strip small{{color:var(--muted);font-size:12.5px}}
.nums{{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}}
.num{{background:var(--panel);border:1px solid #2c2f42;border-radius:12px;padding:18px 20px}}
.num strong{{display:block;font-size:clamp(30px,4.6vw,40px);line-height:1.1;color:var(--accent);letter-spacing:-1px;font-variant-numeric:tabular-nums}}
.num span{{display:block;font-weight:600;margin-top:6px}}.num small{{display:block;color:var(--muted);font-size:13px;word-break:keep-all}}
.hbars{{display:grid;gap:9px;padding:20px}}
.hb{{display:grid;grid-template-columns:64px 1fr 62px 40px;align-items:center;gap:10px;font-size:14px}}
.hb .hl{{color:#f5f4ff;white-space:nowrap}}.ht{{height:14px;background:#243640;border-radius:4px;overflow:hidden}}.ht span{{display:block;height:100%;background:linear-gradient(90deg,#6f62c9,#a99aff);border-radius:4px}}
.hb strong{{text-align:right;font-variant-numeric:tabular-nums}}.hb small{{color:var(--muted);text-align:right;font-variant-numeric:tabular-nums}}
.long .hb{{grid-template-columns:150px 1fr 62px}}
.years{{display:grid;grid-template-columns:repeat(10,1fr);gap:8px;align-items:end;height:210px;padding:26px 16px 12px}}
.yr{{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}}
.yb{{width:100%;max-width:46px;background:linear-gradient(180deg,#a99aff,#6f62c9);border-radius:5px 5px 0 0;position:relative}}
.yb em{{position:absolute;top:-20px;left:-6px;right:-6px;text-align:center;font-style:normal;font-size:12.5px;font-weight:600;color:#f5f4ff}}
.yr small{{color:var(--muted);font-size:11px;margin-top:6px}}
.fmt{{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:12px}}.fmt div{{background:var(--panel);border:1px solid #2c2f42;border-radius:12px;padding:14px 18px}}
.fmt strong{{display:block;font-size:30px;line-height:1.1;font-variant-numeric:tabular-nums}}.fmt i{{font-style:normal;font-size:15px;margin-left:2px}}.fmt small{{color:var(--muted);font-size:13px}}
.bar{{display:flex;height:16px;border:1px solid var(--teal);border-radius:6px;overflow:hidden;background:#243640}}
.covers{{display:grid;grid-template-columns:repeat(6,1fr);gap:12px}}
figure{{margin:0;background:var(--panel);border-radius:10px;overflow:hidden}}
figure img{{display:block;width:100%;height:auto;aspect-ratio:2/3;object-fit:cover;background:#282a3a}}
figcaption{{padding:7px 8px 9px;font-size:12.5px;line-height:1.35;word-break:keep-all}}figcaption small{{display:block;color:var(--muted);font-size:11px;margin-top:2px}}
.all{{display:block;margin-top:16px;text-align:center;border:1px solid var(--teal);border-radius:10px;padding:13px;color:var(--accent);font-weight:600;text-decoration:none;background:linear-gradient(125deg,#1b2833,#203a42)}}.all:hover{{border-color:var(--accent)}}
.note{{color:var(--muted);font-size:12px;margin-top:48px;border-top:1px solid #2c2f42;padding-top:14px;word-break:keep-all}}
@media(max-width:720px){{.covers{{grid-template-columns:repeat(3,1fr)}}.nums{{grid-template-columns:repeat(2,1fr);gap:8px}}.num{{padding:14px}}.strip{{grid-template-columns:repeat(2,1fr);row-gap:14px}}.strip>div:nth-child(3){{border-left:0}}
.fmt{{gap:6px}}.fmt div{{padding:10px}}.fmt strong{{font-size:22px}}.fmt small{{font-size:11px}}.hbars{{padding:16px 12px}}.hb{{grid-template-columns:52px 1fr 50px 32px;gap:6px;font-size:13px}}.long .hb{{grid-template-columns:1fr 50px;row-gap:3px}}.long .hl{{grid-column:1/-1}}
.years{{gap:4px;padding:26px 8px 12px}}.yr small{{font-size:9.5px}}.yb em{{font-size:10px}}}}
</style></head><body><main>
<div class="eyebrow">MY WATCH REPORT</div>
<h1>애니메이션 감상 결과</h1>
<a class="top-all" href="list.html">전체 목록 보기 →</a>
<div class="box strip"><div><small>시청 완료</small><strong>{n}편</strong></div><div><small>본 화수</small><strong>{EP:,}화</strong></div><div><small>시청 시간(추정)</small><strong>약 {hours:,}h</strong></div><div><small>완주율</small><strong>{comp}%</strong></div></div>
<h2>숫자로 보는 취향</h2>
<div class="nums">{numcards}</div>
<h2>장르 TOP 10</h2>
<div class="box hbars">{genre_bars}</div>
<h2>방영 연도</h2>
<div class="box years" role="img" aria-label="5년 단위 방영 연도별 시청 완료 작품 수">{years}</div>
<h2>형식</h2>
<div class="fmt">{fmt_big}</div>
<div class="bar" role="img" aria-label="형식별 비율">{fbar}</div>
<h2>본 작품 중 많이 알려진 작품</h2>
<div class="covers">{covers}</div>
<a class="all" href="list.html">본 작품 {n}편 전체 목록 보기 →</a>
<p class="note">개인 애니메이션 아카이브에서 내보낸 기록(2026년 12월)으로 만든 페이지입니다. 한 시리즈의 여러 시즌은 아카이브 결과 화면과 같은 기준으로 한 편으로 셉니다. 화수는 본 작품마다 방영이 끝난 시즌을 모두 더한 값입니다(유희왕은 ZEXAL까지, 디지몬은 크로스워즈까지, 카드파이트!! 뱅가드는 첫 시리즈만). 시청 시간은 TV·ONA·스페셜 1화 24분, OVA 28분, 극장판 105분, 짧은 편 2~3분으로 잡은 추정치입니다. 완주율은 끝까지 본 작품 ÷ (끝까지 본 작품 + 중도 하차)입니다. 한 작품이 여러 장르에 들어갈 수 있습니다. 「많이 알려진 작품」은 AniList 인기 순이며, 표지 이미지 출처도 AniList입니다.</p>
</main></body></html>'''
open('page/index.html','w').write(page)
print(len(page),G[:3],dec,hours)
