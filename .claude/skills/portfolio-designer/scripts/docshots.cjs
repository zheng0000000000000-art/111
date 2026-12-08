// 긴 HTML 문서를 화면 높이만큼 나눠 찍는다: 데스크톱 1280, 휴대폰 390, 어두운 데스크톱.
// 사용: node docshots.cjs <문서.html 절대경로> <출력 폴더 절대경로> [최대 장수, 기본 40]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [file, out, maxArg] = process.argv.slice(2);
const max = Number(maxArg || 40);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const runs = [['desk', 1280, 'light'], ['phone', 390, 'light'], ['dark', 1280, 'dark']];
  for (const [name, w, scheme] of runs) {
    const pg = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1, colorScheme: scheme });
    await pg.goto('file://' + file);
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(500);
    const h = await pg.evaluate(() => document.documentElement.scrollHeight);
    const sw = await pg.evaluate(() => document.documentElement.scrollWidth);
    const n = Math.min(Math.ceil(h / 900), max);
    for (let i = 0; i < n; i++) {
      await pg.evaluate(y => window.scrollTo(0, y), i * 900);
      await pg.waitForTimeout(150);
      await pg.screenshot({ path: path.join(out, `${name}-${String(i).padStart(2, '0')}.png`) });
    }
    console.log(name, 'pages', n, 'height', h, sw > w ? `가로 넘침 ${sw}px` : '');
    await pg.close();
  }
  await b.close();
})();
