// deck.json 순서대로 모든 슬라이드를 1920x1080 한 쪽씩 PDF로 만든다.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const root = process.argv[2], outPdf = process.argv[3];
const blobDir = '/home/user/111/portfolio/img';
const blobMap = JSON.parse(fs.readFileSync(path.join(__dirname, 'blobmap.json'), 'utf8'));
(async () => {
  const deck = JSON.parse(fs.readFileSync(path.join(root, 'project/deck.json'), 'utf8'));
  const css = fs.readFileSync(path.join(root, 'project/deck.css'), 'utf8');
  const links = Object.values(deck.faces).map(f => `<link rel="stylesheet" href="${f.href}">`).join('');
  const body = deck.order.map(id => {
    let h = fs.readFileSync(path.join(root, 'project/slides', id + '.html'), 'utf8');
    h = h.replace(/\/_blob\/([0-9a-f]{32})/g, (m, k) => 'file://' + path.join(blobDir, blobMap[k] || 'missing.jpg'));
    return h.replace(/<aside>[\s\S]*?<\/aside>/, '');
  }).join('\n');
  const doc = `<!doctype html><html><head><meta charset="utf-8">${links}<style>@page{size:1920px 1080px;margin:0} html,body{margin:0} body{counter-reset:page 0} section{position:relative;width:1920px;height:1080px;box-sizing:border-box;overflow:hidden;break-after:page} *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact} .in{animation:none!important}\n${css}</style></head><body>${body}</body></html>`;
  const f = path.join(path.dirname(outPdf), '_deck_all.html');
  fs.writeFileSync(f, doc);
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await pg.goto('file://' + f);
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(1500);
  await pg.pdf({ path: outPdf, width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true });
  await b.close();
  fs.unlinkSync(f);
})();
