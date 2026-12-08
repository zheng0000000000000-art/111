import re, sys, os, shutil
src, here, old, out = sys.argv[1:5]   # codex src dir, this dir, old prototype dir (local images), output dir
full = open(src + '/../game.html', encoding='utf-8').read()
urls = sorted(set(re.findall(r'https://(?:raw\.githubusercontent\.com|assets\.st-note\.com)[^"\']+', full)))
name = {u: ('bg%d.jpg' if 'st-note' in u else 'p%02d.webp') % i for i, u in enumerate(urls)}
data = open(src + '/data.js', encoding='utf-8').read()
for u, n in name.items(): data = data.replace(u, 'img/' + n)
data = re.sub(r',\s*"url":\s*"img/bg\d+\.jpg"', '', data)   # 전투 배경은 쓰지 않는다
assert 'githubusercontent' not in data
sim = open(src + '/sim.js', encoding='utf-8').read()
scn = open(here + '/scn.js', encoding='utf-8').read()
ui = open(here + '/ui.js', encoding='utf-8').read()
page = open(here + '/page.html', encoding='utf-8').read()
html = page + '<script>\n' + data + '\n' + sim + '\n' + scn + '\n' + ui + '\nboot();\n</script>\n'
os.makedirs(out + '/img', exist_ok=True)
need, used = [], []
for m in re.finditer(r'"name":\s*"([^"]+)",\s*"title"', data):
    nm = m.group(1)
    if "'" + nm + "'" in scn:
        need.append(re.search(r'"portrait":\s*"(img/[^"]+)"', data[m.end():]).group(1)); used.append(nm)
for f in sorted(set(need)): shutil.copy(old + '/' + f, out + '/' + f)
open(out + '/game.html', 'w', encoding='utf-8').write(html)
open(out + '/index.html', 'w', encoding='utf-8').write('<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n</head><body>\n' + html + '\n</body></html>\n')
print(len(html) // 1024, 'KB', len(set(need)), 'images', used)
