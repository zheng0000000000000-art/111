"""긴 HTML 문서에서 본문만 글로 뽑는다. 그림은 [그림: …] / [사진: …], 각주는 [번호], 캡션은 (그림 설명)으로 바꾼다.
사용: python3 extract.py <문서.html> <출력.txt>"""
import re, html, sys
src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
if '</style>' in s:
    s = s[s.index('</style>'):]
s = re.sub(r'<script.*?</script>', '', s, flags=re.S)
s = re.sub(r'<svg.*?</svg>', lambda m: '[그림: ' + ' / '.join(re.findall(r'<text[^>]*>(.*?)</text>', m.group(0), re.S)) + ']', s, flags=re.S)
s = re.sub(r'<img[^>]*alt="([^"]*)"[^>]*>', r'[사진: \1]', s)
s = re.sub(r'<figcaption[^>]*>', '\n(그림 설명) ', s)
s = re.sub(r'<(h[1-4]|p|li|tr|div|section|figure)[^>]*>', '\n', s)
s = re.sub(r'</t[dh]>', ' | ', s)
s = re.sub(r'<sup>.*?</sup>', lambda m: '[' + re.sub(r'<[^>]+>', '', m.group(0)) + ']', s, flags=re.S)
s = re.sub(r'<[^>]+>', '', s)
s = html.unescape(s)
s = re.sub(r'[ \t]+', ' ', s)
s = re.sub(r'\n\s*\n+', '\n', s)
open(out, 'w', encoding='utf-8').write(s)
print(out, len(s.splitlines()), 'lines')
