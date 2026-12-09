import json,html
g=json.load(open('grouped.json'));s={o['id']:o for o in json.load(open('slim.json'))};m={r['id']:r for r in json.load(open('members.json'))}
EX={550,20552,114072,98231,21820,114811,115107,204482,101594,15611,111144,109260,191994}
NONE={o['id'] for o in s.values() if o['st']=='none'}
FIXNAME={1145:'귀멸의 칼날',287:'바키',99426:'우주보다 먼 곳',117989:'여신 기숙사의 사감님',110640:'진격! 거인중학교 극장판',21014:'남쪽 섬의 델라짱',2951:'은혼 (스페셜)',13517:'류가죠 나나나의 매장금 (PV)'}
KO={'Action':'액션','Adventure':'모험','Comedy':'코미디','Drama':'드라마','Fantasy':'판타지','Horror':'공포','Mystery':'미스터리','Romance':'로맨스','Sci-Fi':'SF','Slice of Life':'일상','Sports':'스포츠','Supernatural':'초자연','Thriller':'스릴러','Music':'음악','Psychological':'심리','Mecha':'메카'}
FMT={'TV':'TV','TV_SHORT':'TV 단편','MOVIE':'극장판','OVA':'OVA','ONA':'ONA','SPECIAL':'스페셜','MUSIC':'뮤직'}
rows=[]
for r in g:
    st=r['st']
    if r['id']==287: st='completed'
    if st!='completed': continue
    o=s.get(r['src']) or {}
    if r['id']==287: o=dict(ro='Baki',y=2018,f='ONA',p=0,ep=26)
    mem=m.get(r['id'],{}).get('mem',[])
    fin=[x for x in mem if x['st']=='FINISHED' and x['ep'] and x['id'] not in EX and x['id'] not in NONE]
    ep=sum(x['ep'] for x in fin) or (o.get('ep') or 0)
    if r['id']==287: ep=103
    if r['id']==481 or r['nm'].startswith('유희왕'): pass
    yrs=sorted({x.get('y') for x in []})
    nm=FIXNAME.get(r['id'],FIXNAME.get(r['src'],r['nm']))
    rows.append(dict(n=nm,o=o.get('ro') or '',y=o.get('y') or r['y'],f=FMT.get(o.get('f') or r['f'],o.get('f') or ''),e=ep,g=[KO[x] for x in (r['g'] or []) if x in KO],p=o.get('p') or 0,s=len(fin) or 1))
# 유희왕 GX 화수 더하기
for x in rows:
    if x['n'].startswith('유희왕'): x['e']+=180
rows.sort(key=lambda x:-x['p'])
data=json.dumps(rows,ensure_ascii=False,separators=(',',':'))
genres=sorted({gg for x in rows for gg in x['g']})
opts=''.join(f'<option>{gg}</option>' for gg in ['액션','코미디','드라마','판타지','로맨스','일상','모험','초자연','SF','심리','미스터리','스릴러','공포','메카','음악','스포츠'])
page=f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>본 작품 전체 목록</title><style>
:root{{color-scheme:dark;--bg:#10111a;--panel:#1c1e2b;--accent:#a99aff;--muted:#a7a9be;--teal:#4bcbb8}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:#f5f4ff;font:15px/1.55 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}}
main{{max-width:980px;margin:auto;padding:32px 18px 56px}}a{{color:var(--accent);text-decoration:none}}a:hover{{text-decoration:underline}}
.back{{font-size:14px}}.eyebrow{{color:var(--accent);letter-spacing:2px;font-size:12px;font-weight:600;margin-top:22px}}
h1{{font-size:clamp(26px,4.4vw,38px);margin:8px 0 18px;letter-spacing:-1px}}
.tools{{display:grid;grid-template-columns:1fr auto auto auto;gap:8px;margin-bottom:10px}}
input,select{{font:inherit;color:inherit;background:var(--panel);border:1px solid #3a3d50;border-radius:9px;padding:9px 11px}}input:focus,select:focus{{outline:2px solid var(--accent);outline-offset:1px}}
.count{{color:var(--muted);font-size:13px;margin:4px 0 12px}}.count b{{color:var(--accent)}}
ol{{list-style:none;margin:0;padding:0;display:grid;gap:6px}}
li{{display:grid;grid-template-columns:1fr auto;gap:2px 14px;background:var(--panel);border:1px solid #2c2f42;border-radius:10px;padding:10px 14px}}
.t{{font-weight:600;word-break:keep-all}}.o{{grid-column:1;color:var(--muted);font-size:12.5px;overflow-wrap:anywhere}}
.m{{grid-row:1/3;grid-column:2;text-align:right;font-size:13px;color:var(--muted);white-space:nowrap;align-self:center}}.m b{{color:#f5f4ff;font-weight:600}}
.gs{{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}}.gs span{{font-size:11.5px;border:1px solid #42635f;border-radius:999px;padding:1px 8px;color:#cfe9e4}}
.more{{display:block;margin:16px auto 0;font:inherit;color:inherit;background:var(--panel);border:1px solid var(--teal);border-radius:9px;padding:10px 22px;cursor:pointer}}
@media(max-width:640px){{.tools{{grid-template-columns:1fr 1fr 1fr}}.tools input{{grid-column:1/-1}}li{{grid-template-columns:1fr}}.m{{grid-row:auto;grid-column:1;text-align:left}}}}
</style></head><body><main>
<a class="back" href="./">← 감상 결과로</a>
<div class="eyebrow">MY WATCH LIST</div>
<h1>본 작품 전체 목록</h1>
<div class="tools"><input id="q" type="search" placeholder="제목 검색 (한글·원제)" aria-label="제목 검색">
<select id="gn" aria-label="장르"><option value="">전체 장르</option>{opts}</select>
<select id="fm" aria-label="형식"><option value="">전체 형식</option><option>TV</option><option>극장판</option><option>OVA</option><option>ONA</option><option>스페셜</option><option>TV 단편</option></select>
<select id="so" aria-label="정렬"><option value="p">인기순</option><option value="y">최신순</option><option value="yo">오래된순</option><option value="e">화수 많은 순</option><option value="n">가나다순</option></select></div>
<p class="count" id="count"></p>
<ol id="list"></ol>
<button class="more" id="more" type="button">더 보기</button>
</main><script>
const D={data};const $=id=>document.getElementById(id);let shown=60;
function view(){{const q=$('q').value.trim().toLowerCase(),gn=$('gn').value,fm=$('fm').value,so=$('so').value;
let r=D.filter(x=>(!q||x.n.toLowerCase().includes(q)||x.o.toLowerCase().includes(q))&&(!gn||x.g.includes(gn))&&(!fm||x.f===fm));
const c={{p:(a,b)=>b.p-a.p,y:(a,b)=>(b.y||0)-(a.y||0),yo:(a,b)=>(a.y||9999)-(b.y||9999),e:(a,b)=>b.e-a.e,n:(a,b)=>a.n.localeCompare(b.n,'ko')}}[so];r.sort(c);
$('count').innerHTML='<b>'+r.length.toLocaleString()+'</b>편'+(r.length!==D.length?' / 전체 '+D.length.toLocaleString()+'편':'');
const ol=$('list');ol.replaceChildren();for(const x of r.slice(0,shown)){{const li=document.createElement('li');
const t=document.createElement('span');t.className='t';t.textContent=x.n;const o=document.createElement('span');o.className='o';o.textContent=x.o!==x.n?x.o:'';
const m=document.createElement('span');m.className='m';m.innerHTML='<b>'+(x.y||'')+'</b> · '+x.f+(x.e?' · '+x.e+'화':'')+(x.s>1?' · '+x.s+'개 시즌':'');
const gs=document.createElement('span');gs.className='gs';for(const gg of x.g){{const s=document.createElement('span');s.textContent=gg;gs.append(s)}}
li.append(t,m,o,gs);ol.append(li)}}$('more').hidden=r.length<=shown}}
for(const id of ['q','gn','fm','so'])$(id).addEventListener('input',()=>{{shown=60;view()}});$('more').onclick=()=>{{shown+=120;view()}};view();
</script></body></html>'''
open('page/list.html','w').write(page);print(len(rows),len(page))
