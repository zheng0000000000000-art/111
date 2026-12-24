// 빌드한 게임을 실제 브라우저로 확인한다. 먼저 `npm run build`.
// 사용: node e2e/play.mjs [이름 일부]
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = new URL('./shots/', import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });

// itch.io처럼 하위 폴더에서 여는 경우를 함께 본다
const DIST = new URL('../dist/', import.meta.url).pathname;
const SUB = `${DIST}sub`;
rmSync(SUB, { recursive: true, force: true });
cpSync(DIST, `${SHOTS}../.sub`, { recursive: true });
cpSync(`${SHOTS}../.sub`, SUB, { recursive: true });
rmSync(`${SHOTS}../.sub`, { recursive: true });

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

check('틀리면 열기 초기화', DESKTOP, async (page) => {
  const heat = () => page.$eval('.heat .track i', (i) => parseFloat(i.style.width));
  for (let i = 0; i < 6; i++) await key(page);
  await page.waitForTimeout(150);
  assert((await heat()) > 0, '열기가 쌓임');
  await page.keyboard.press(String(((await answerOf(page) + 1) % 4) + 1));
  assert((await page.locator('.pop').allTextContents()).includes('열기 초기화'), '이유를 알려줌');
  await page.waitForTimeout(150);
  equal(await heat(), 0, '열기');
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

check('하루가 끝나면 신문', DESKTOP, async (page) => {
  await key(page);
  assert(!(await page.isVisible('.open-news')), '첫날에는 신문이 없음');
  assert((await page.textContent('.day')).includes('1일째 / 13일'), '며칠째');
  equal(await page.textContent('.today'), '오늘 남은 4,999표', '남은 표');
  await reopen(page, (f) => Object.assign(f.state, {
    stage: 1, rawTotals: [5000, 0, 0, 0], raw: [35999, 0, 0, 0], arrived: ['demon2', 'church2'], letters: ['demon2'], days: undefined,
  }));
  equal(await page.textContent('.today'), '오늘 남은 1표', '하루 끝 직전');
  await page.click('.letter');
  await page.click('dialog.event [data-choice="accept"]');
  await key(page);
  await page.waitForSelector('.open-news.fresh');
  assert((await page.textContent('.day')).includes('3일째'), '다음 날');
  assert(!(await page.isVisible('dialog[open]')), '게임을 멈추지 않음');
  await page.click('.open-news');
  const text = await page.textContent('dialog.news');
  assert(text.includes('쌍둥이 투표함') && text.includes('영주는 침실까지') && text.includes('오늘의 정산'), text);
  await shot(page, 'news');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  assert(!(await page.isVisible('.open-news.fresh')), '읽은 신문');
  await reopen(page, (f) => { f.state.raw = [134999, 0, 0, 0]; f.state.days.today.day = 3; });
  await key(page);
  await page.click('.open-news.fresh');
  await page.click('dialog.news .prev');
  assert((await page.textContent('dialog.news .date')).includes('2일째'), '지난 신문');
  assert(await page.isDisabled('dialog.news .prev'), '더 이전은 없음');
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

check('탭 알림을 놓쳐도 저장 전에 멈춤', DESKTOP, async (page, context) => {
  // 뒤로 가기로 되살아난 화면은 storage 이벤트를 받지 못한다
  await page.addInitScript(() => window.addEventListener('storage', (e) => e.stopImmediatePropagation()));
  await page.reload();
  await key(page);
  const second = await context.newPage();
  await second.goto(URL_);
  await second.waitForSelector('.ballot');
  assert(!(await page.isVisible('dialog.other-tab')), '이벤트를 못 받음');
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.waitForSelector('dialog.other-tab[open]');
});

check('저장소를 비워도 다시 저장', DESKTOP, async (page) => {
  await page.evaluate(() => localStorage.clear());
  await key(page);
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  equal((await read(page))?.state.raw.reduce((a, b) => a + b, 0), 1, '저장됨');
});

check('뒤로 가기로 엔딩이 닫히지 않음', DESKTOP, async (page) => {
  await key(page);
  await nearEnd(page, 2);
  await key(page);
  await page.click('dialog.result .primary');
  await page.waitForSelector('dialog.ending[open]');
  // 안드로이드의 뒤로 가기는 keydown 없이 창을 닫으려 한다. 사이에 다른 호출이 끼면 재현되지 않는다
  await page.evaluate(() => window.addEventListener('keydown', (e) => e.stopImmediatePropagation(), true));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  assert(await page.isVisible('dialog.ending'), '엔딩이 남아 있음');
  await page.click('dialog.ending .primary');
  await page.waitForTimeout(300);
  assert(!(await page.isVisible('dialog.ending')), '버튼으로는 닫힘');
});

for (const size of [[360, 740], [720, 800], DESKTOP]) {
  check(`용지 크기 ${size[0]}`, size, async (page) => {
    await key(page);
    const kinds = {
      보통: { answer: 0, marks: [0], special: null },
      빈표: { answer: 3, marks: [], special: null },
      두번찍힘: { answer: 3, marks: [0, 2], special: null },
      녹은표: { answer: 1, marks: [1], special: 'slime' },
      희미한표: { answer: 1, marks: [1], special: 'ghost' },
      그을린표: { answer: 1, marks: [1], special: 'dragon' },
      녹은무효표: { answer: 3, marks: [0, 2], special: 'slime' },
    };
    const sizes = {};
    for (const [name, ballot] of Object.entries(kinds)) {
      await reopen(page, (f) => Object.assign(f.state, { ballot, tutorial: 3 }));
      const box = await page.locator('.stack .ballot').boundingBox();
      sizes[name] = [box.x, box.y, box.width, box.height].map(Math.round).join(' ');
      await page.locator('.spot').screenshot({ path: `${SHOTS}ballot${size[0]}-${name}.png` });
      // 틀렸을 때의 안내 문구에도 그대로여야 한다
      await page.keyboard.press(String(((ballot.answer + 1) % 4) + 1));
      await page.waitForTimeout(150);
      const after = await page.locator('.stack .ballot').boundingBox();
      sizes[`${name} 틀림`] = [after.x, after.y, after.width, after.height].map(Math.round).join(' ');
    }
    const odd = Object.entries(sizes).filter(([, v]) => v !== sizes['보통']);
    assert(!odd.length, `보통 ${sizes['보통']} / ${odd.map(([n, v]) => `${n} ${v}`).join(' / ')}`);
  });
}

check('저장이 막힌 브라우저', DESKTOP, async (page) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('막힘'); } }));
  await page.reload();
  await page.waitForSelector('.toasts p');
  assert((await page.textContent('.toasts')).includes('저장할 수 없어요'), '안내');
  await key(page);
  equal(await total(page), 1, '게임은 됨');
});

for (const size of [[360, 740], DESKTOP]) {
  check(`전경 그림 ${size[0]}`, size, async (page) => {
    await key(page);
    const none = { goblin: 0, golem: 0, circle: 0, office: 0 };
    const many = { goblin: 30, golem: 12, circle: 9, office: 9 };
    const done = [0, 5000, 305000];
    for (const stage of [0, 1, 2]) {
      for (const [name, staff] of [['빈', none], ['가득', many]]) {
        await reopen(page, (f) => {
          Object.assign(f.state, { stage, staff, phase: 'counting', raw: [1, 0, 0, 0], rawTotals: [done[stage], 0, 0, 0], letters: [], arrived: [] });
          Object.assign(f.state, name === '가득' ? { faith: 2, fraud: 2 } : { faith: 0, fraud: 0 });
        });
        if (name === '가득') for (let i = 0; i < 13; i++) await key(page);
        await page.waitForTimeout(700);
        await page.locator('.hall').screenshot({ path: `${SHOTS}hall${size[0]}-${stage}-${name}.png` });
      }
    }
  });
}

check('창구 손님', DESKTOP, async (page) => {
  await key(page);
  const guests = { human: [], orc: [], slime: [], elf: [], ghost: [], dragon: [], imp: ['demon1'], nun: ['church1'], demonKing: ['demon4'], pope: ['church4'] };
  for (const [name, letters] of Object.entries(guests)) {
    await reopen(page, (f) => Object.assign(f.state, { letters, arrived: letters, race: letters.length ? 'human' : name }));
    await page.waitForTimeout(900);
    await page.locator('.view').screenshot({ path: `${SHOTS}guest-${name}.png` });
  }
});

const NEAR = [[0, 5000, 0], [1, 300000, 5000], [2, 16000000, 305000]];
/** 단계가 끝나기 직전으로 간다. 표는 처음 지지율대로 채운다. */
const nearEnd = (page, stage, extra = {}) => reopen(page, (f) => {
  const [, votes, done] = NEAR[stage];
  const split = (n) => { const v = [n * 0.44, n * 0.26, n * 0.22].map(Math.floor); return [...v, n - v[0] - v[1] - v[2]]; };
  Object.assign(f.state, { stage, phase: 'counting', raw: split(votes - 1), rawTotals: split(done), letters: [], ...extra });
});

check('처음부터 다음 선거까지', DESKTOP, async (page) => {
  await key(page);
  const events = ['demon1', 'church1', 'demon2', 'church2', 'demon3', 'church3', 'demon4', 'church4'];
  await nearEnd(page, 0, { arrived: events.slice(0, 1) });
  await key(page);
  await page.waitForSelector('dialog.result[open]');
  assert((await page.textContent('dialog.result')).includes('편지가 1통'), '답하지 않은 편지를 알려줌');
  await page.keyboard.press('Escape');
  assert(await page.isVisible('dialog.result'), 'Esc로 닫히지 않음');
  assert((await page.textContent('dialog.result')).includes('이세계 첫 개표 시작'), '결과 창의 신문');
  await shot(page, 'result');
  await page.dblclick('dialog.result .primary');
  assert((await page.textContent('h1')).includes('영주의 성'), '한 단계만 넘어감');
  await nearEnd(page, 1, { arrived: events });
  await key(page);
  await page.click('dialog.result .primary');
  assert((await page.textContent('h1')).includes('왕궁'), '왕국');
  await nearEnd(page, 2, { arrived: events });
  await key(page);
  await page.click('dialog.result .primary');
  await page.waitForSelector('dialog.ending[open]');
  equal(await page.textContent('dialog.ending h2'), '용사 당선', '엔딩');
  await page.reload();
  await page.waitForSelector('dialog.ending[open]');
  await page.click('dialog.ending .primary');
  assert((await page.textContent('h1')).includes('마을'), '다음 선거');
  equal(await gold(page), 0, '금화는 처음부터');
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const { state } = await read(page);
  equal(state.endings.join(), 'hero', '엔딩 기록');
  assert(state.stamps.includes('fief') && state.stamps.length >= 2, '도장 유지');
  const rate = parseFloat((await page.textContent('[data-upgrade="goblin"] .effect')).match(/[\d.]+/)[0]);
  equal(rate, Math.floor(0.5 * 2 * (1 + 0.04 * state.stamps.length) * 10) / 10, '생산 2배');
});

check('편지를 읽는 중에 단계가 끝남', DESKTOP, async (page) => {
  await key(page);
  await nearEnd(page, 0, { letters: ['demon1'], arrived: ['demon1', 'church1'], staff: { goblin: 1, golem: 0, circle: 0, office: 0 } });
  await page.click('.letter');
  await page.waitForTimeout(4000);
  assert(await page.isVisible('dialog.event'), '편지가 열려 있음');
  await page.click('dialog.event [data-choice="accept"]');
  await page.waitForSelector('dialog.result[open]');
  assert(!(await page.textContent('dialog.result')).includes('답하지 않은'), '답한 편지는 남지 않음');
});

check('상자의 종이 수', DESKTOP, async (page) => {
  const sheets = () => page.locator('.sheet:visible').count();
  equal(await sheets(), 11, '새 상자');
  for (let i = 0; i < 10; i++) await key(page);
  equal(await sheets(), 1, '열 장 뒤');
  await key(page);
  equal(await sheets(), 0, '마지막 한 장');
  await key(page);
  equal(await sheets(), 11, '다음 상자');
});

for (const size of [[360, 740], [390, 844], [640, 740], [720, 800], [900, 700], DESKTOP]) {
  check(`하루 화면 ${size[0]}`, size, async (page) => {
    await key(page);
    for (const [when, raw] of [['아침', 36500], ['낮', 76000], ['노을', 107000], ['밤', 131500]]) {
      await reopen(page, (f) => Object.assign(f.state, {
        stage: 1, rawTotals: [5000, 0, 0, 0], raw: [raw, 0, 0, 0], boxLeft: 12, tutorial: 3, days: undefined,
        arrived: ['demon2', 'church2', 'demon3'], letters: when === '낮' ? [] : ['demon2'],
        staff: { goblin: 9, golem: 4, circle: 2, office: 0 }, faith: 1,
      }));
      // 신문 단추가 가장 긴 때를 만든다
      await page.evaluate(() => { const b = document.querySelector('.open-news'); b.hidden = false; b.textContent = '새 신문'; new MutationObserver(() => { if (b.hidden) b.hidden = false; }).observe(b, { attributes: true }); });
      await page.waitForTimeout(1000);
      const box = (sel) => page.locator(sel).boundingBox();
      const ballot = await box('.stack .ballot');
      const buttons = await box('.letter-spot');
      const apart = buttons.y + buttons.height <= ballot.y || buttons.x + buttons.width <= ballot.x;
      assert(apart, `단추가 용지를 가림 ${JSON.stringify([buttons, ballot])}`);
      const view = await box('.view');
      if (size[0] <= 620) assert(buttons.x + buttons.width <= view.x + view.width, '단추가 창구를 넘침');
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      equal(wide, 0, '가로로 넘침');
      const [stats, last] = [await box('.stats'), await box('.standings')];
      assert(last.y + last.height <= stats.y + stats.height + 0.5, '통계 칸이 넘침');
      const [note, spot] = [await box('.note'), await box('.spot')];
      assert(note.y + note.height <= spot.y + spot.height + 1, '안내 글이 넘침');
      const sheet = await page.$$eval('.sheet', (xs) => Math.max(...xs.map((x) => x.getBoundingClientRect().bottom)));
      assert(sheet <= note.y + 1, '더미가 안내 글을 가림');
      const folded = await page.$$eval('.tray strong', (xs) => xs.some((x) => x.offsetHeight > 34 || x.offsetLeft < 0));
      assert(!folded, '표 수가 꺾임');
      await shot(page, `day${size[0]}-${when}`);
    }
  });
}

for (const size of [[360, 640], DESKTOP]) {
  check(`결과 창의 단추와 신문 ${size[0]}`, size, async (page) => {
    await key(page);
    await nearEnd(page, 1, { arrived: ['demon2', 'church2', 'demon3', 'church3'], letters: ['demon3', 'church3'], days: undefined });
    await page.click('.letter');
    await page.click('dialog.event [data-choice="accept"]');
    await key(page);
    await page.waitForSelector('dialog.result[open]');
    const b = await page.locator('dialog.result .primary').boundingBox();
    assert(b.y >= 0 && b.y + b.height <= size[1], `단추가 화면 밖 ${b.y}`);
    equal(await page.textContent('dialog.result .primary'), '왕국으로 가기', '조사');
    await shot(page, `result${size[0]}`);
    await page.click('dialog.result .primary');
    await page.waitForTimeout(200);
    assert(!(await page.isVisible('.open-news.fresh')), '결과 창에서 본 신문은 읽은 것');
  });
}

check('신문을 읽는 중에 새 신문', DESKTOP, async (page) => {
  await key(page);
  const base = { stage: 1, rawTotals: [5000, 0, 0, 0], arrived: ['demon2', 'church2'], letters: [] };
  await reopen(page, (f) => Object.assign(f.state, { ...base, raw: [35999, 0, 0, 0], days: undefined }));
  await key(page);
  await page.waitForSelector('.open-news.fresh');
  assert((await page.textContent('.news-status')).includes('새 신문'), '화면 낭독기 안내');
  // 새로고침해도 안 읽은 신문은 그대로
  await reopen(page, (f) => { f.state.raw = [134900, 0, 0, 0]; f.state.days.today.day = 3; f.state.staff.goblin = 25; });
  await page.waitForSelector('.open-news.fresh');
  await page.click('.open-news');
  assert(await page.isDisabled('dialog.news .next'), '아직 다음 신문이 없음');
  await page.waitForSelector('dialog.news .next:not([disabled])', { timeout: 12000 });
  await page.click('dialog.news .next');
  assert((await page.textContent('dialog.news .date')).includes('3일째'), '새 신문으로 넘김');
});

check('편지는 30초 뒤 사라짐', DESKTOP, async (page) => {
  await page.clock.install();
  await key(page);
  await reopen(page, (f) => Object.assign(f.state, { letters: ['demon1'], arrived: ['demon1'] }));
  const run = async (seconds) => { for (let i = 0; i < seconds * 2; i++) await page.clock.runFor(500); };
  await run(20);
  assert(await page.isVisible('.letter'), '20초에는 있음');
  await page.click('.letter');
  assert((await page.textContent('dialog.event')).includes('30초'), '안내');
  await shot(page, 'letter-note');
  await run(20);
  assert(await page.isVisible('dialog.event'), '읽는 동안에는 기다림');
  await page.keyboard.press('Escape');
  await run(8);
  assert(await page.isVisible('.letter'), '28초에는 있음');
  await shot(page, 'letter-wait');
  await run(3);
  assert(!(await page.isVisible('.letter')), '30초 뒤 사라짐');
  assert((await page.textContent('.toasts')).includes('임프가 기다리다 돌아갔어요'), '알림');
});

// 왕국의 마지막 사건까지, 저장이 아니라 편지의 선택으로 엔딩을 가른다
const ROUTES = {
  용사: { accept: [], ending: '용사 당선' },
  마왕: { accept: ['demon'], ending: '마왕 당선' },
  교황: { accept: ['church'], ending: '교황 당선' },
  무효: { accept: ['demon', 'church'], ending: '선거 무효' },
};
for (const [name, route] of Object.entries(ROUTES)) {
  check(`엔딩 ${name}`, DESKTOP, async (page) => {
    await key(page);
    // 직원만으로 몇 초 안에 끝나게 한다
    const boost = (stage) => reopen(page, (f) => {
      f.state.staff = stage === 2 ? { goblin: 0, golem: 0, circle: 0, office: 850 } : stage ? { goblin: 0, golem: 0, circle: 0, office: 27 } : { goblin: 0, golem: 27, circle: 0, office: 0 };
    });
    for (const stage of [0, 1, 2]) {
      await boost(stage);
      for (let tries = 0; ; tries++) {
        assert(tries < 40, `${stage}단계가 끝나지 않음`);
        await page.waitForSelector('.letter:visible, dialog.result[open]', { timeout: 25000 });
        const done = await page.isVisible('dialog.result');
        const letter = done ? page.locator('dialog.result .secondary') : page.locator('.letter');
        if (!(await letter.isVisible())) { if (done) break; continue; }
        // 결과 창이 뜨는 순간과 겹치면 다시 본다
        if (!(await letter.click({ timeout: 1000 }).then(() => true, () => false))) continue;
        const accept = page.locator('dialog.event [data-choice="accept"]');
        if (await accept.count()) {
          const church = (await page.textContent('dialog.event')).includes('교황 +5%p');
          const yes = route.accept.includes(church ? 'church' : 'demon');
          await page.click(`dialog.event [data-choice="${yes ? 'accept' : 'refuse'}"]`);
        } else await page.click('dialog.event [data-choice="ignore"]');
      }
      await page.click('dialog.result .primary');
    }
    await page.waitForSelector('dialog.ending[open]');
    equal(await page.textContent('dialog.ending h2'), route.ending, '엔딩');
    await page.waitForTimeout(200);
    await shot(page, `ending-${name}`);
  });
}

check('키보드만으로', DESKTOP, async (page) => {
  const press = async (selector, k = 'Enter') => { await tabTo(page, selector); await page.keyboard.press(k); };
  await press(`.tray[data-slot="${await answerOf(page)}"]`);
  equal(await total(page), 1, '분류');
  await nearEnd(page, 0, { gold: 50, arrived: ['demon1', 'church1'] });
  await press('[data-upgrade="goblin"]');
  await press('.open-settings');
  assert(await page.isVisible('dialog.settings'), '설정 열기');
  await page.keyboard.press('Escape');
  assert(!(await page.isVisible('dialog.settings')), '설정 닫기');
  await page.waitForSelector('dialog.result[open]');
  await press('dialog.result .primary');
  assert((await page.textContent('h1')).includes('영주의 성'), '다음 단계');
});
async function tabTo(page, selector) {
  for (let i = 0; i < 40; i++) {
    if (await page.evaluate((s) => document.activeElement?.matches(s), selector)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab으로 닿지 않음: ${selector}`);
}

check('하위 폴더', DESKTOP, async (page) => {
  await page.goto(`${URL_}sub/index.html`);
  await page.waitForSelector('.ballot');
  assert(await page.evaluate(() => document.fonts.load('14px Galmuri14').then((f) => f.length > 0)), '글꼴');
  await key(page);
  equal(await total(page), 1, '분류');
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
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await runCheck(queue.shift()); }));
await browser.close();
await server.close();
rmSync(SUB, { recursive: true, force: true });
console.log(failed ? `${failed}개 실패` : '모두 통과');
process.exit(failed ? 1 : 0);
