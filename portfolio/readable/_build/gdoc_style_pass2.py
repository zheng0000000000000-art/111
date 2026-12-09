import json
d=json.load(open('doc.json'));body=d['tabs'][0]['documentTab']['body']['content']
def rgb(h): h=h.lstrip('#');return {"color":{"rgbColor":{k:round(int(h[i:i+2],16)/255,3) for k,i in (("red",0),("green",2),("blue",4))}}}
pt=lambda x:{"magnitude":x,"unit":"PT"};R=lambda a,b:{"startIndex":a,"endIndex":b}
def txt(p): return ''.join(e.get('textRun',{}).get('content','') for e in p['elements'])
END=body[-1]['endIndex'];Q=[]
Q.append({"updateParagraphStyle":{"range":R(1,END-1),"paragraphStyle":{"keepWithNext":False},"fields":"keepWithNext"}})
for el in body:
    if 'paragraph' in el:
        p=el['paragraph'];st=p['paragraphStyle'].get('namedStyleType');t=txt(p);a,b=el['startIndex'],el['endIndex']
        fg=p['elements'][0].get('textRun',{}).get('textStyle',{}).get('foregroundColor')
        grey= fg and fg['color']['rgbColor'].get('red',0)>0.4 and fg['color']['rgbColor'].get('red',0)<0.45
        if st.startswith('HEADING') or (grey and t.strip() and not t.startswith('[도식')) or t.startswith('제출 전 이 장'):
            Q.append({"updateParagraphStyle":{"range":R(a,b),"paragraphStyle":{"keepWithNext":True},"fields":"keepWithNext"}})
        bd=p['paragraphStyle'].get('borderLeft',{}).get('padding',{}).get('magnitude')
        if bd:
            Q.append({"updateParagraphStyle":{"range":R(a,b),"paragraphStyle":{"indentStart":pt(bd+1),"indentEnd":pt(bd+1),"indentFirstLine":pt(bd+1)},"fields":"indentStart,indentEnd,indentFirstLine"}})
        if t.startswith('[첫 단계]') or t.startswith('[다음 단계]'):
            Q.append({"updateTextStyle":{"range":R(a,b-1),"textStyle":{},"fields":"backgroundColor"}})
    elif 'table' in el:
        t=el['table'];loc={"index":el['startIndex']}
        Q.append({"updateParagraphStyle":{"range":R(el['startIndex']+1,el['endIndex']-1),"paragraphStyle":{"spaceAbove":pt(0),"spaceBelow":pt(0),"lineSpacing":100},"fields":"spaceAbove,spaceBelow,lineSpacing"}})
        Q.append({"updateTableCellStyle":{"tableRange":{"tableCellLocation":{"tableStartLocation":loc,"rowIndex":0,"columnIndex":0},"rowSpan":t['rows'],"columnSpan":t['columns']},"tableCellStyle":{"paddingTop":pt(5),"paddingBottom":pt(5),"paddingLeft":pt(6),"paddingRight":pt(6)},"fields":"paddingTop,paddingBottom,paddingLeft,paddingRight"}})
        Q.append({"updateTableCellStyle":{"tableRange":{"tableCellLocation":{"tableStartLocation":loc,"rowIndex":0,"columnIndex":0},"rowSpan":1,"columnSpan":t['columns']},"tableCellStyle":{"contentAlignment":"MIDDLE"},"fields":"contentAlignment"}})
        r0=t['tableRows'][0]['tableCells']
        Q.append({"updateTextStyle":{"range":R(r0[0]['startIndex']+1,r0[-1]['endIndex']-1),"textStyle":{"bold":True,"foregroundColor":rgb('#111827')},"fields":"bold,foregroundColor"}})
# 「그림 2. ...」 cell
import re
for el in body:
    if 'table' in el:
        for r in el['table']['tableRows']:
            for c in r['tableCells']:
                for x in c['content']:
                    if 'paragraph' in x and txt(x['paragraph']).startswith('「그림 2.'):
                        s=x['startIndex'];tt=txt(x['paragraph']).rstrip('\n')
                        Q.append({"deleteContentRange":{"range":R(s+len(tt)-1,s+len(tt))}})
                        Q.append({"deleteContentRange":{"range":R(s,s+1)}})
json.dump(Q,open('b2.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(Q),len(json.dumps(Q,ensure_ascii=False,separators=(',',':'))))
