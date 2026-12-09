import json
s={o['id']:o for o in json.load(open('slim.json'))};m=json.load(open('members.json'))
# 사용자 확인(2026-12): 유희왕은 ZEXAL까지(GX 포함), 디지몬은 크로스워즈까지, 뱅가드는 첫 시리즈만
EX={550,20552,114072,98231, 21820,114811,115107,204482, 101594,15611,111144,109260,191994}
NONE={o['id'] for o in s.values() if o['st']=='none'}  # 사용자가 '안 봄'으로 표시한 작품
ADD=[(482,'TV',180),(97888,'ONA',26+13+12+27+13+12)]  # 바키 2018~2026 시즌 합계 (그래플러 바키 제외)  # 유희왕 GX: 기록에 없지만 시청
M={'TV':24,'ONA':24,'OVA':28,'SPECIAL':24,'TV_SHORT':3,'MOVIE':105,'MUSIC':4}
tot=0;mins=0
for r in m:
    fin=[x for x in r['mem'] if x['st']=='FINISHED' and x['ep'] and x['id'] not in EX and x['id'] not in NONE]
    if not fin:
        o=s[r['src']];e=o['ep'] or 1;tot+=o['ep'] or 0;mins+=e*(2 if o['ro']=='Chiikawa' else M[o['f']]);continue
    for x in fin: tot+=x['ep'];mins+=x['ep']*M.get(x['f'],24)
for _,f,e in ADD: tot+=e;mins+=e*M[f]
json.dump({'ep':tot,'hours':mins/60},open('totals.json','w'));print(tot,mins/60)
