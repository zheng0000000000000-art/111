import { expect, test } from 'vitest';
import { advance, buy, newGame, sortBallot, tick } from '../src/core/engine.ts';
import { decodeSave, encodeSave, type SaveFile } from '../src/core/save.ts';
import { seeded } from './helpers.ts';

function played(): SaveFile {
  const rng = seeded(3);
  const state = newGame(rng);
  for (let i = 0; i < 40; i++) sortBallot(state, state.ballot.answer, rng);
  buy(state, 'goblin');
  tick(state, 30);
  state.heat = 60;
  return { state, savedAt: 1_700_000_000_000, settings: { sound: true, reduceMotion: null } };
}

test('저장했다가 읽으면 열기만 빼고 같다', () => {
  const file = played();
  const back = decodeSave(encodeSave(file));
  expect(back).toEqual({ ...file, state: { ...file.state, heat: 0 } });
  expect(file.state.heat).toBe(60);
});

test('모든 단계와 화면에서 저장을 읽을 수 있다', () => {
  const rng = seeded(4);
  const file = played();
  const s = file.state;
  const check = () => expect(decodeSave(encodeSave(file))).not.toBeNull();
  for (let i = 0; i < 3; i++) {
    s.staff.office = 60;
    tick(s, 3); check();
    tick(s, 5000); check();
    expect(s.phase).toBe('stageDone');
    advance(s, rng); check();
  }
  expect(s.phase).toBe('ended');
});

test('모르는 칸은 버린다', () => {
  const data = JSON.parse(encodeSave(played()));
  data.state.extra = 1;
  expect(decodeSave(JSON.stringify(data))!.state).not.toHaveProperty('extra');
});

test.each(['', '{', '{}', 'null', '[]', '3'])('읽을 수 없는 글자는 거절한다: %j', (text) => {
  expect(decodeSave(text)).toBeNull();
});

type Break = [name: string, change: (d: any) => void];
const breaks: Break[] = [
  ['다른 버전', (d) => { d.state.version = 2; }],
  ['음수 금화', (d) => { d.state.gold = -1; }],
  ['빈 금화', (d) => { d.state.gold = null; }],
  ['글자 금화', (d) => { d.state.gold = '5'; }],
  ['표 3칸', (d) => { d.state.raw = [1, 2, 3]; }],
  ['음수 표', (d) => { d.state.raw = [-1, 2, 3, 4]; }],
  ['표 수 초과', (d) => { d.state.raw = [5000, 1, 0, 0]; }],
  ['끝난 단계의 표 불일치', (d) => { d.state.stage = 1; }],
  ['끝나지 않았는데 결과 화면', (d) => { d.state.phase = 'stageDone'; }],
  ['없는 단계', (d) => { d.state.stage = 5; }],
  ['신앙 5', (d) => { d.state.faith = 5; }],
  ['검은손 6', (d) => { d.state.fraud = 6; }],
  ['모르는 편지', (d) => { d.state.letters = ['x']; }],
  ['도착하지 않은 편지', (d) => { d.state.letters = ['demon1']; }],
  ['겹친 도장', (d) => { d.state.stamps = ['first', 'first']; }],
  ['모르는 도장', (d) => { d.state.stamps = ['x']; }],
  ['모르는 엔딩', (d) => { d.state.endings = ['x']; }],
  ['직원 빠짐', (d) => { delete d.state.staff.golem; }],
  ['직원 1.5명', (d) => { d.state.staff.golem = 1.5; }],
  ['너무 큰 묶음', (d) => { d.state.bundle = 9999; }],
  ['모르는 종족', (d) => { d.state.race = 'cat'; }],
  ['용지 없음', (d) => { delete d.state.ballot; }],
  ['정답과 도장이 다름', (d) => { d.state.ballot = { answer: 0, marks: [1], special: null }; }],
  ['시각 없음', (d) => { delete d.savedAt; }],
  ['설정 없음', (d) => { delete d.settings; }],
];
test.each(breaks)('망가진 저장은 거절한다: %s', (_name, change) => {
  const data = JSON.parse(encodeSave(played()));
  change(data);
  expect(decodeSave(JSON.stringify(data))).toBeNull();
});
