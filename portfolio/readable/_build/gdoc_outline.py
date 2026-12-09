import json,sys
d=json.load(open(sys.argv[1]))
d=d.get('content',d)
print('REV',d.get('revisionId'))
body=d['tabs'][0]['documentTab']['body']['content']
json.dump(d,open('doc.json','w'))
def txt(p): return ''.join(e.get('textRun',{}).get('content','') for e in p['elements'])
for el in body:
    if 'paragraph' in el:
        p=el['paragraph'];st=p['paragraphStyle'].get('namedStyleType','')
        ts=p['elements'][0].get('textRun',{}).get('textStyle',{})
        c=ts.get('foregroundColor',{}).get('color',{}).get('rgbColor',{})
        print(el['startIndex'],el['endIndex'],st[:9],'B' if 'bullet' in p else ' ',repr(txt(p)[:50]),'I' if ts.get('italic') else '', 'grey' if c else '')
    elif 'table' in el:
        t=el['table'];print(el['startIndex'],el['endIndex'],'TABLE',t['rows'],'x',t['columns'], repr('|'.join(txt(c['content'][0]['paragraph']).strip() for c in t['tableRows'][0]['tableCells'])[:60]))
