import json,re
d=json.load(open('doc.json'));dt=d['tabs'][0]['documentTab'];body=dt['body']['content']
def rgb(h): h=h.lstrip('#');return {"color":{"rgbColor":{"red":round(int(h[0:2],16)/255,3),"green":round(int(h[2:4],16)/255,3),"blue":round(int(h[4:6],16)/255,3)}}}
def pt(x): return {"magnitude":x,"unit":"PT"}
def R(a,b): return {"startIndex":a,"endIndex":b}
def txt(p): return ''.join(e.get('textRun',{}).get('content','') for e in p['elements'])
END=body[-1]['endIndex']
Q=[]
ts=lambda a,b,s,f: Q.append({"updateTextStyle":{"range":R(a,b),"textStyle":s,"fields":",".join(s)}})
ps=lambda a,b,s,f: Q.append({"updateParagraphStyle":{"range":R(a,b),"paragraphStyle":s,"fields":",".join(s)}})
# whole doc font + no italic + line spacing
ts(1,END-1,{"weightedFontFamily":{"fontFamily":"Noto Sans KR","weight":400},"italic":False,"fontSize":pt(10.5)},"weightedFontFamily,italic,fontSize")
ps(1,END-1,{"lineSpacing":115},"lineSpacing")
for el in body:
    if 'table' in el: ts(el['startIndex'],el['endIndex'],{"fontSize":pt(10)},"fontSize")
prev=None
for el in body:
    if 'paragraph' in el:
        a,b=el['startIndex'],el['endIndex'];p=el['paragraph'];st=p['paragraphStyle'].get('namedStyleType');t=txt(p)
        tsr=p['elements'][0].get('textRun',{}).get('textStyle',{})
        grey=bool(tsr.get('foregroundColor'))
        if st=='HEADING_1':
            ts(a,b-1,{"fontSize":pt(22),"bold":True,"foregroundColor":rgb('#111827')},"fontSize,bold,foregroundColor");ps(a,b,{"spaceAbove":pt(0),"spaceBelow":pt(6)},"spaceAbove,spaceBelow")
        elif st=='HEADING_2':
            col='#b45309' if t.startswith('작성 지침') else '#111827'
            ts(a,b-1,{"fontSize":pt(16),"bold":True,"foregroundColor":rgb(col)},"fontSize,bold,foregroundColor");ps(a,b,{"spaceAbove":pt(20),"spaceBelow":pt(4),"keepWithNext":True},"spaceAbove,spaceBelow,keepWithNext")
        elif st=='HEADING_3':
            ts(a,b-1,{"fontSize":pt(12),"bold":True,"foregroundColor":rgb('#374151')},"fontSize,bold,foregroundColor");ps(a,b,{"spaceAbove":pt(12),"spaceBelow":pt(4),"keepWithNext":True},"spaceAbove,spaceBelow,keepWithNext")
        elif t=='[도식 자리]\n':
            bd={"color":rgb('#9ca3af'),"width":pt(1),"padding":pt(18),"dashStyle":"DASH"}
            ts(a,b-1,{"fontSize":pt(9),"foregroundColor":rgb('#6b7280')},"fontSize,foregroundColor")
            ps(a,b,{"alignment":"CENTER","borderTop":bd,"borderBottom":bd,"borderLeft":bd,"borderRight":bd,"spaceAbove":pt(12),"spaceBelow":pt(16),"keepWithNext":True},"alignment,borderTop,borderBottom,borderLeft,borderRight,spaceAbove,spaceBelow,keepWithNext")
        elif t=='\n' and prev=='table':
            ts(a,b,{"fontSize":pt(6)},"fontSize");ps(a,b,{"spaceAbove":pt(0),"spaceBelow":pt(0),"lineSpacing":100},"spaceAbove,spaceBelow")
        elif t=='\n' and grey:  # writing area
            ts(a,b,{"fontSize":pt(10.5),"foregroundColor":rgb('#1f2937')},"fontSize,foregroundColor");ps(a,b,{"spaceBelow":pt(6)},"lineSpacing,spaceBelow")
        elif grey:
            ts(a,b-1,{"fontSize":pt(9),"foregroundColor":rgb('#6b7280')},"fontSize,foregroundColor")
            if a==18: ps(a,b,{"spaceAbove":pt(2),"spaceBelow":pt(12),"lineSpacing":115},"spaceAbove,spaceBelow")
            else: ps(a,b,{"spaceAbove":pt(0),"spaceBelow":pt(6),"keepWithNext":True},"spaceAbove,spaceBelow,lineSpacing,keepWithNext")
        else:
            pass
        prev='p'
    elif 'table' in el:
        prev='table';t=el['table'];s=el['startIndex'];loc={"index":s}
        Q.append({"pinTableHeaderRows":{"tableStartLocation":loc,"pinnedHeaderRowsCount":1}})
        Q.append({"updateTableRowStyle":{"tableStartLocation":loc,"tableRowStyle":{"preventOverflow":True},"fields":"preventOverflow"}})
        Q.append({"updateTableCellStyle":{"tableRange":{"tableCellLocation":{"tableStartLocation":loc,"rowIndex":0,"columnIndex":0},"rowSpan":1,"columnSpan":t['columns']},
            "tableCellStyle":{"backgroundColor":rgb('#d9efe8'),"borderBottom":{"color":rgb('#9fb8b0'),"width":pt(1.5),"dashStyle":"SOLID"}},"fields":"backgroundColor,borderBottom"}})
        h=[txt(c['content'][0]['paragraph']).strip() for c in t['tableRows'][0]['tableCells']]
        def W(ws):
            for i,w in enumerate(ws): Q.append({"updateTableColumnProperties":{"tableStartLocation":loc,"columnIndices":[i],"tableColumnProperties":{"widthType":"FIXED_WIDTH","width":pt(w)},"fields":"widthType,width"}})
        if t['columns']==2 and h[0] in ('항목','용어','줄','값'): W([136.8,331.2])
        if h==['구분','정보','이유']: W([115.2,150,202.8])
        # table text size + placeholder cells
        for ri,r in enumerate(t['tableRows']):
            for c in r['tableCells']:
                ct=''.join(txt(x['paragraph']) for x in c['content'] if 'paragraph' in x)
                a,b=c['startIndex']+1,c['endIndex']-1
                if b<=a: continue
                if ri>0 and ct.strip().startswith('('):
                    ts(a,b,{"fontSize":pt(9),"foregroundColor":rgb('#6b7280')},"fontSize,foregroundColor")

# [ ] placeholders highlight (not in headings)
for el in body:
    if 'paragraph' in el and el['paragraph']['paragraphStyle'].get('namedStyleType')=='NORMAL_TEXT': els=[el]
    elif 'table' in el: els=[x for r in el['table']['tableRows'] for c in r['tableCells'] for x in c['content'] if 'paragraph' in x]
    else: continue
    for pe in els:
        for e in pe['paragraph']['elements']:
            tr=e.get('textRun');
            if not tr: continue
            for m in re.finditer(r'\[[^\]\n]+\]',tr['content']):
                # utf16 offset (Korean BMP so same)
                a=e['startIndex']+m.start();ts(a,a+len(m.group()),{"backgroundColor":rgb('#fff4cc')},"backgroundColor")
# checklist: checkbox bullets
cl=[el for el in body if 'paragraph' in el and el['startIndex']>=2935]
a,b=cl[0]['startIndex'],cl[-1]['endIndex']
Q.append({"deleteParagraphBullets":{"range":R(a,b)}})
Q.append({"createParagraphBullets":{"range":R(a,b),"bulletPreset":"BULLET_CHECKBOX"}})
ps(a,b,{"spaceAbove":pt(0),"spaceBelow":pt(3)},"spaceAbove,spaceBelow")
json.dump(Q,open('b1.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(Q),len(json.dumps(Q,ensure_ascii=False,separators=(',',':'))))
