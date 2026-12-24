// 빌드한 게임을 실제 브라우저로 확인한다. 먼저 `npm run build`.
// 사용: node e2e/play.mjs [이름 일부]
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = new URL('./shots/', import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });

const server = await preview({ preview: { port: 4179, strictPort: false }, logLevel: 'error' });
const URL_ = server.resolvedUrls.local[0];
const browser = await chromium.launch();
const checks = [];
const check = (name, size, run) => checks.push({ name, size, run });

const assert = (ok, message) => { if (!ok) throw new Error(message); };
const equal = (a, b, message) => assert(Object.is(a, b), `${message}: ${a} !== ${b}`);

/** 화면에 보이는 도장만 보고 정답을 고른다 */
const answerOf = (page) => page.evaluate(() => {
  const rows = [...document.querySelectorAll('.stack .ballot .row')];
  const marked = rows.flatMap((r, i) => ('marked' in r.dataset ? [i] : []));
  return marked.length === 1 ? marked[0] : 3;
});
const counts = (page) => page.$$eval('.tray strong', (xs) => xs.map((x) => Number(x.textContent.replace(/,/g, ''))));
const total = async (page) => (await counts(page)).reduce((a, b) => a + b, 0);
const gold = async (page) => Number((await page.textContent('.gold strong')).replace(/,/g, ''));
const key = async (page) => page.keyboard.press(String((await answerOf(page)) + 1));
const shot = (page, name) => page.screenshot({ path: `${SHOTS}${name}.png` });

async function dragTo(page, slot, { drop = true } = {}) {
  const from = await page.locator('.stack .ballot').boundingBox();
  const to = await page.locator(`.tray[data-slot="${slot}"]`).boundingBox();
  await page.mouse.move(from.x + 50, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 4 });
  if (drop) await page.mouse.up();
}

const DESKTOP = [1200, 760];

check('세 가지 방법으로 분류', DESKTOP, async (page) => {
  await dragTo(page, await answerOf(page));
  equal(await total(page), 1, '끌기');
  await page.click(`.tray[data-slot="${await answerOf(page)}"]`);
  equal(await total(page), 2, '누르기');
  await key(page);
  equal(await total(page), 3, '숫자키');
});

check('틀리면 0.4초 뒤 다시', DESKTOP, async (page) => {
  const right = await answerOf(page);
  const label = await page.getAttribute('.stack .ballot', 'aria-label');
  await page.keyboard.press(String(((right + 1) % 4) + 1));
  equal(await total(page), 0, '틀린 표는 세지 않음');
  equal(await page.getAttribute('.stack .ballot', 'aria-label'), label, '용지가 남음');
  await page.waitForTimeout(600);
  await key(page);
  equal(await total(page), 1, '다시 분류');
});

check('첫 고용', DESKTOP, async (page) => {
  await shot(page, 'first');
  for (let i = 0; i < 40 && (await gold(page)) < 20; i++) await key(page);
  assert((await page.textContent('.say')).includes('고블린을 고용'), '고용 안내');
  await page.click('[data-upgrade="goblin"]');
  await page.waitForTimeout(150);
  assert(!(await page.textContent('.rate')).includes('초당 0표'), '초당 표가 늘어남');
  const before = await total(page);
  await page.waitForTimeout(3000);
  assert((await total(page)) > before, '저절로 세어짐');
  await page.click('[data-upgrade="office"]', { force: true });
  equal((await page.textContent('[data-upgrade="office"] strong')), '???', '잠긴 직원');
});

check('편지와 뒷돈', DESKTOP, async (page) => {
  for (let i = 0; i < 1400 && !(await page.isVisible('.letter')); i++) await key(page);
  assert(await page.isVisible('.letter'), '마을 25%에서 편지가 옴');
  const before = { gold: await gold(page), votes: await counts(page) };
  await page.click('.letter');
  await shot(page, 'letter');
  await page.keyboard.press('1');
  equal((await counts(page)).join(), before.votes.join(), '창이 열려 있으면 숫자키 무시');
  await page.click('[data-choice="accept"]');
  const after = { gold: await gold(page), votes: await counts(page) };
  assert(after.gold >= before.gold + 200, '금화를 받음');
  assert(after.votes[1] > before.votes[1] && after.votes[0] < before.votes[0], '표가 바뀜');
  const sum = (v) => v.reduce((a, b) => a + b, 0);
  equal(sum(after.votes), sum(before.votes), '합계는 그대로');
  assert(!(await page.isVisible('.letter')), '편지가 사라짐');
});

check('누르고 있어도 한 장', DESKTOP, async (page) => {
  const k = String((await answerOf(page)) + 1);
  for (let i = 0; i < 6; i++) await page.keyboard.down(k);
  await page.keyboard.up(k);
  equal(await total(page), 1, '반복 입력');
});

check('끌기가 끊겨도 계속', DESKTOP, async (page) => {
  const home = await page.locator('.stack .ballot').boundingBox();
  const back = async (why) => {
    const now = await page.locator('.stack .ballot').boundingBox();
    assert(Math.abs(now.x - home.x) < 2 || why === '창 크기', `${why}: 제자리`);
    assert(!(await page.$('.ballot.dragging')), `${why}: 끌기 끝남`);
  };
  await dragTo(page, 0, { drop: false });
  await page.evaluate(() => document.querySelector('.stack').dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1 })));
  await back('취소');
  await page.mouse.up();
  await dragTo(page, 0, { drop: false });
  await page.evaluate(() => document.querySelector('.stack').dispatchEvent(
    new PointerEvent('pointerup', { pointerId: 77, clientX: 1, clientY: 1 })));
  assert(await page.$('.ballot.dragging'), '두 번째 손가락은 무시');
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.waitForTimeout(100);
  await back('창 크기');
  await page.mouse.up();
  const before = await total(page);
  await dragTo(page, await answerOf(page));
  equal(await total(page), before + 1, '다음 분류');
});

for (const size of [[360, 740], [720, 800], DESKTOP]) {
  check(`폭 ${size[0]}`, size, async (page) => {
    for (let i = 0; i < 25; i++) await key(page);
    await page.waitForTimeout(300);
    const { scroll, inner } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: innerWidth }));
    assert(scroll <= inner, `가로로 넘침: ${scroll} > ${inner}`);
    const small = await page.$$eval('button', (xs) => xs.filter((x) => x.offsetHeight && x.offsetHeight < 44).map((x) => x.className));
    equal(small.length, 0, `작은 버튼 ${small}`);
    await page.screenshot({ path: `${SHOTS}w${size[0]}.png`, fullPage: true });
    await page.click('.open-board');
    await shot(page, `board${size[0]}`);
  });
}

const SAVE = 'isekai-vote:save';
const read = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SAVE);
/** 저장을 고쳐 넣고 다시 연다. 닫히며 덮어쓰지 않도록 탭 소유권을 먼저 비운다. */
async function reopen(page, change) {
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const file = await read(page);
  change(file);
  await page.evaluate(([k, v]) => {
    localStorage.setItem('isekai-vote:owner', 'e2e');
    localStorage.setItem(k, v);
  }, [SAVE, JSON.stringify(file)]);
  await page.reload();
  await page.waitForSelector('.ballot');
}

check('새로고침 뒤 이어 하기', DESKTOP, async (page) => {
  for (let i = 0; i < 15; i++) await key(page);
  const before = await gold(page);
  await page.reload();
  await page.waitForSelector('.ballot');
  equal(await total(page), 15, '표');
  equal(await gold(page), before, '금화');
});

check('자리를 비운 동안', DESKTOP, async (page) => {
  await key(page);
  await reopen(page, (f) => { f.savedAt -= 3600_000; f.state.staff.goblin = 1; });
  await page.waitForSelector('dialog.away[open]');
  const text = await page.textContent('dialog.away');
  assert(text.includes('1시간') && text.includes('936표'), text); // 0.5표 × 도장 1개 1.04 × 50% × 3600초
  assert(Math.abs((await total(page)) - 937) <= 3, '표가 더해짐');
});

check('망가진 저장', DESKTOP, async (page) => {
  await page.evaluate((k) => { localStorage.setItem('isekai-vote:owner', 'e2e'); localStorage.setItem(k, '{망가짐'); }, SAVE);
  await page.reload();
  await page.waitForSelector('.toasts p');
  assert((await page.textContent('.toasts')).includes('저장을 읽을 수 없어'), '안내');
  equal(await total(page), 0, '새 게임');
  equal(await page.evaluate(() => localStorage.getItem('isekai-vote:broken')), '{망가짐', '보관');
});

check('설정 창', DESKTOP, async (page) => {
  for (let i = 0; i < 12; i++) await key(page);
  const before = await gold(page);
  await page.click('.open-settings');
  const exported = await page.inputValue('#export-text');
  await page.fill('#import-text', '');
  await page.type('#import-text', '1234');
  await page.click('.import');
  assert((await page.textContent('.message')).includes('그대로예요'), '실패 안내');
  equal(await total(page), 12, '입력 칸의 숫자는 분류하지 않음');
  equal(await gold(page), before, '진행 유지');
  await shot(page, 'settings');
  await page.click('.reset');
  equal(await total(page), 12, '한 번으로는 지우지 않음');
  await page.click('.reset');
  equal(await total(page), 0, '두 번 눌러 처음부터');
  await page.click('.open-settings');
  await page.fill('#import-text', exported);
  await page.click('.import');
  equal(await total(page), 12, '가져오기');
  await page.check('#motion');
  assert(await page.evaluate(() => document.documentElement.classList.contains('still')), '움직임 줄이기');
});

check('탭 두 개', DESKTOP, async (page, context) => {
  for (let i = 0; i < 5; i++) await key(page);
  const second = await context.newPage();
  await second.goto(URL_);
  await second.waitForSelector('.ballot');
  await page.waitForSelector('dialog.other-tab[open]');
  await second.bringToFront();
  const start = await total(second);
  for (let i = 0; i < 3; i++) await key(second);
  await second.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const saved = (await read(second)).state.raw.reduce((a, b) => a + b, 0);
  equal(saved, start + 3, '나중 탭의 진행이 남음');
});

check('저장이 막힌 브라우저', DESKTOP, async (page) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('막힘'); } }));
  await page.reload();
  await page.waitForSelector('.toasts p');
  assert((await page.textContent('.toasts')).includes('저장할 수 없어요'), '안내');
  await key(page);
  equal(await total(page), 1, '게임은 됨');
});

const filter = process.argv[2] ?? '';
let failed = 0;
async function runCheck({ name, size, run }) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] } });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('request', (r) => { if (!r.url().startsWith(URL_) && !/^(data|blob):/.test(r.url())) problems.push(`외부 요청 ${r.url()}`); });
  try {
    await page.goto(URL_);
    await page.waitForSelector('.ballot');
    await run(page, context);
    assert(problems.length === 0, `오류: ${problems.join(' / ')}`);
    console.log(`통과  ${name}`);
  } catch (error) {
    failed++;
    await shot(page, `fail-${name}`).catch(() => {});
    console.log(`실패  ${name}: ${error.message.split('\n')[0]}`);
  }
  await context.close();
}
const queue = checks.filter((c) => c.name.includes(filter));
await Promise.all(Array.from({ length: 3 }, async () => { while (queue.length) await runCheck(queue.shift()); }));
await browser.close();
await server.close();
console.log(failed ? `${failed}개 실패` : '모두 통과');
process.exit(failed ? 1 : 0);
