import json,collections,html
g=json.load(open('grouped.json'));s={o['id']:o for o in json.load(open('slim.json'))};sel=json.load(open('sel.json'))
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
hours=round(EP*24/60)
page=f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>애니메이션 감상 결과</title><style>
:root{{color-scheme:dark;--bg:#10111a;--panel:#1c1e2b;--accent:#a99aff;--muted:#a7a9be;--teal:#4bcbb8;--line:#354c55}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:#f5f4ff;font:15px/1.6 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}}
main{{max-width:980px;margin:auto;padding:40px 18px 56px}}
.eyebrow{{color:var(--accent);letter-spacing:2px;font-size:12px;font-weight:600}}
h1{{font-size:clamp(30px,5.4vw,50px);line-height:1.2;margin:10px 0 12px;letter-spacing:-1.5px;word-break:keep-all}}
h1 b{{color:var(--accent)}}
.lead{{color:var(--muted);margin:0;max-width:640px;word-break:keep-all}}
h2{{font-size:19px;margin:44px 0 14px}}h2:after{{content:'';display:block;width:32px;height:2px;margin-top:8px;background:var(--accent)}}
.box{{border:1px solid var(--teal);border-radius:12px;background:linear-gradient(125deg,#1b2833,#203a42);box-shadow:0 5px 22px #0003}}
.strip{{display:grid;grid-template-columns:repeat(4,1fr);text-align:center;padding:18px 4px;margin-top:28px}}
.strip>div+div{{border-left:1px solid var(--line)}}.strip strong{{display:block;font-size:clamp(22px,4vw,32px);color:var(--accent);line-height:1.2}}.strip small{{color:var(--muted);font-size:12px}}
.traits{{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}}
.trait{{background:var(--panel);border:1px solid #2c2f42;border-radius:12px;padding:18px 20px}}
.trait h3{{margin:0 0 6px;font-size:17px}}.trait p{{margin:0;color:var(--muted);font-size:14px;word-break:keep-all}}.trait p b{{color:#f5f4ff;font-weight:600}}
.covers{{display:grid;grid-template-columns:repeat(6,1fr);gap:12px}}
figure{{margin:0;background:var(--panel);border-radius:10px;overflow:hidden}}
figure img{{display:block;width:100%;height:auto;aspect-ratio:2/3;object-fit:cover;background:#282a3a}}
figcaption{{padding:7px 8px 9px;font-size:12.5px;line-height:1.35;word-break:keep-all}}figcaption small{{display:block;color:var(--muted);font-size:11px;margin-top:2px}}
.genres{{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px}}
.genre{{border:1px solid #42635f;background:linear-gradient(145deg,#233c43,#1b2833);border-radius:10px;text-align:center;padding:14px 6px}}
.genre[data-rank="0"]{{border-color:#f1cf82}}.genre[data-rank="1"]{{border-color:#a3f5e2}}.genre[data-rank="2"]{{border-color:#a0b9cd}}
.gi{{display:block;font-size:24px;margin-bottom:4px}}.genre strong{{display:block;font-size:21px;color:var(--accent)}}.genre small{{color:var(--muted)}}
.years{{display:grid;grid-template-columns:repeat(10,1fr);gap:8px;align-items:end;height:200px;padding:20px 16px 12px}}
.yr{{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}}
.yb{{width:100%;max-width:46px;background:linear-gradient(180deg,#a99aff,#6f62c9);border-radius:5px 5px 0 0;position:relative}}
.yb em{{position:absolute;top:-19px;left:0;right:0;text-align:center;font-style:normal;font-size:12px;color:#f5f4ff}}
.yr small{{color:var(--muted);font-size:11px;margin-top:6px}}
.bar{{display:flex;height:18px;border:1px solid var(--teal);border-radius:6px;overflow:hidden;background:#243640}}
.legend{{display:flex;gap:14px;flex-wrap:wrap;font-size:13px;margin-top:10px}}
.now{{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}}.now li{{background:var(--panel);border:1px solid #2c2f42;border-radius:999px;padding:6px 14px;font-size:14px}}
.note{{color:var(--muted);font-size:12px;margin-top:48px;border-top:1px solid #2c2f42;padding-top:14px;word-break:keep-all}}
@media(max-width:720px){{.covers{{grid-template-columns:repeat(3,1fr)}}.traits{{grid-template-columns:1fr}}.strip{{grid-template-columns:repeat(2,1fr);row-gap:14px}}.strip>div:nth-child(3){{border-left:0}}.genres{{grid-template-columns:repeat(4,1fr);gap:6px}}.genre{{padding:10px 2px;font-size:12.5px}}.genre strong{{font-size:17px}}.gi{{font-size:20px}}.years{{gap:4px;padding:20px 8px 12px}}.yr small{{font-size:9.5px}}.yb em{{font-size:10px}}}}
</style></head><body><main>
<div class="eyebrow">MY WATCH REPORT</div>
<h1>애니메이션 <b>{n}편</b>을<br>끝까지 본 사람</h1>
<p class="lead">1984년 「바람계곡의 나우시카」부터 2026년 신작까지 봤습니다. 다 합치면 {EP:,}화, 하루 2시간씩 보면 약 {hours/2/365:.0f}년 걸리는 분량입니다.</p>
<div class="box strip"><div><small>시청 완료</small><strong>{n}</strong></div><div><small>본 화수</small><strong>{EP:,}</strong></div><div><small>시청 시간(1화 24분)</small><strong>약 {hours:,}h</strong></div><div><small>완주율</small><strong>{pct(n,n+W+D)}%</strong></div></div>
<h2>이런 사람입니다</h2>
<div class="traits">
<div class="trait"><h3>시작하면 끝까지 본다</h3><p>시청 완료 <b>{n}편</b>, 보는 중 {W}편, 중도 하차는 <b>{D}편</b>뿐입니다.</p></div>
<div class="trait"><h3>웃기고 이야기가 있는 작품</h3><p>완료작의 <b>{pct(G[0][1],n)}%</b>가 코미디, <b>{pct(G[1][1],n)}%</b>가 드라마 장르입니다.</p></div>
<div class="trait"><h3>극장판까지 챙겨 본다</h3><p>TV 시리즈 {F['TV']+F['TV_SHORT']}편과 함께 <b>극장판 {F['MOVIE']}편</b>을 봤습니다.</p></div>
<div class="trait"><h3>2010년대가 중심</h3><p>2010~2019년 작품이 <b>{dec}편({pct(dec,n)}%)</b>입니다. 1980년대 지브리 작품부터 올해 신작까지 고루 봤습니다.</p></div>
</div>
<h2>본 작품 중 많이 알려진 작품</h2>
<div class="covers">{covers}</div>
<h2>장르</h2>
<div class="genres">{genres}</div>
<h2>방영 연도</h2>
<div class="box years" role="img" aria-label="5년 단위 방영 연도별 시청 완료 작품 수">{years}</div>
<h2>형식</h2>
<div class="bar" role="img" aria-label="형식별 비율">{fbar}</div><div class="legend">{fleg}</div>
<h2>지금 보는 중</h2>
<ul class="now">{''.join(f'<li>{e(t)}</li>' for t in watching)}</ul>
<p class="note">개인 애니메이션 아카이브에서 내보낸 기록(2026년 12월)으로 만든 페이지입니다. 한 시리즈의 여러 시즌은 아카이브 결과 화면과 같은 기준으로 한 편으로 셉니다. 화수는 시즌별 완료 기록 {len(raw)}개의 화수를 더한 값입니다. 한 작품이 여러 장르에 들어갈 수 있습니다. 「많이 알려진 작품」은 AniList 인기 순이며, 표지 이미지 출처도 AniList입니다.</p>
</main></body></html>'''
open('page/index.html','w').write(page)
print(len(page),G[:3],dec,hours)
