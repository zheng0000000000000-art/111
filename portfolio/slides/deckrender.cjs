// 슬라이드 미리 보기: deck.json의 순서대로 각 슬라이드를 1920x1080으로 찍고, 넘치는 곳을 알려 준다.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const root = process.argv[2], out = process.argv[3], only = process.argv[4];
const blobDir = '/home/user/111/portfolio/img';
const blobMap = JSON.parse(fs.readFileSync(path.join(__dirname, 'blobmap.json'), 'utf8'));
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const deck = JSON.parse(fs.readFileSync(path.join(root, 'project/deck.json'), 'utf8'));
  const css = fs.readFileSync(path.join(root, 'project/deck.css'), 'utf8');
  const links = Object.values(deck.faces).map(f => `<link rel="stylesheet" href="${f.href}">`).join('');
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const report = [];
  let i = 0;
  for (const id of deck.order) {
    i++;
    if (only && !only.split(',').includes(id)) continue;
    let html = fs.readFileSync(path.join(root, 'project/slides', id + '.html'), 'utf8');
    html = html.replace(/\/_blob\/([0-9a-f]{32})/g, (m, k) => 'file://' + path.join(blobDir, blobMap[k] || 'missing.jpg'));
    html = html.replace(/<aside>[\s\S]*?<\/aside>/, '');
    const doc = `<!doctype html><html><head><meta charset="utf-8">${links}<style>html,body{margin:0}body{counter-reset:page ${i - 1}} section{position:relative;width:1920px;height:1080px;box-sizing:border-box;overflow:hidden} *{box-sizing:border-box} .in{animation:none!important}\n${css}</style></head><body>${html}</body></html>`;
    const f = path.join(out, '_' + id + '.html');
    fs.writeFileSync(f, doc);
    await pg.goto('file://' + f);
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(400);
    const r = await pg.evaluate(() => {
      const s = document.querySelector('section'), issues = [];
      for (const el of s.querySelectorAll('*')) {
        const b = el.getBoundingClientRect();
        if (!b.width) continue;
        const pinned = getComputedStyle(el).position === 'absolute';
        if (b.right > 1920 - 128 + 2 && !pinned) issues.push('오른쪽 넘침 ' + el.tagName + ' ' + (el.textContent || '').trim().slice(0, 20));
        if (b.bottom > 920 + 2 && !pinned && !el.closest('.foot')) issues.push('아래 넘침(' + Math.round(b.bottom) + ') ' + el.tagName + ' ' + (el.textContent || '').trim().slice(0, 20));
        if (el.scrollWidth > el.clientWidth + 2 && el.children.length === 0 && el.tagName !== 'IMG') issues.push('글자 넘침 ' + el.tagName + ' ' + el.textContent.trim().slice(0, 20));
      }
      return [...new Set(issues)].slice(0, 6);
    });
    report.push(i + ' ' + id + (r.length ? ': ' + r.join(' | ') : ': ok'));
    await pg.screenshot({ path: path.join(out, String(i).padStart(2, '0') + '-' + id + '.png') });
  }
  console.log(report.join('\n'));
  await b.close();
})();
