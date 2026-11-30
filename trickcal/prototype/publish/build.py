# 링크용 페이지 만들기: index.html에서 문서 껍데기(doctype/html/head/body)를 빼서 publish/page.html로
import re, pathlib
src = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
s = src.read_text(encoding='utf-8')
for pat in [r'<!doctype html>\s*', r'<html[^>]*>\s*', r'</html>\s*', r'<head>\s*', r'</head>\s*', r'<body>\s*', r'</body>\s*', r'<meta charset="utf-8">\s*', r'<meta name="viewport"[^>]*>\s*']:
    s = re.sub(pat, '', s, flags=re.I)
# 링크 페이지는 Google Fonts 밖의 스타일시트를 막는다 → Pretendard(jsdelivr)는 빼고 시스템 한글 글꼴로 대체
s = re.sub(r'<link rel="stylesheet" href="https://cdn\.jsdelivr\.net/[^"]*">\s*', '', s)
s = re.sub(r'<link rel="preconnect"[^>]*>\s*', '', s)
s = '<meta name="claude:viewport-fit-sides" content="cover">\n' + s
(src.parent / 'publish' / 'page.html').write_text(s, encoding='utf-8')
print('ok', len(s))
