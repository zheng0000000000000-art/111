import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/core/balance.ts';
import { advance, baseRate, newGame, nextElection, shownVotes, sortBallot, tick } from '../src/core/engine.ts';
import { answer, bribeAmount, choicesFor, coolRate, waitForAnswer, type ChoiceId } from '../src/core/events.ts';
import { applyOffline } from '../src/core/offline.ts';
import type { EventId, GameState } from '../src/core/types.ts';
import { seeded, sum } from './helpers.ts';

const rng = seeded(9);
const game = (patch: Partial<GameState> = {}): GameState => Object.assign(newGame(seeded(1)), patch);
const right = (s: GameState) => sortBallot(s, s.ballot.answer, rng);

describe('도착', () => {
  test('개표율에 닿으면 한 번만 도착한다', () => {
    const s = game({ raw: [1249, 0, 0, 0] });
    tick(s, 0.1);
    expect(s.letters).toEqual([]);
    right(s);
    expect(s.letters).toEqual(['demon1']);
    right(s);
    expect(s.letters).toEqual(['demon1']);
    answer(s, 'demon1', 'refuse');
    right(s);
    expect(s.letters).toEqual([]);
  });

  test('한 번에 끝나도 순서대로 모두 온다', () => {
    const s = game({ stage: 1 });
    s.staff.office = 60;
    tick(s, 1000);
    expect(s.phase).toBe('stageDone');
    expect(s.letters).toEqual(['demon2', 'church2', 'demon3', 'church3']);
  });

  test('양심 사건은 검은손이 있을 때만 온다', () => {
    const run = (fraud: number) => {
      const s = game({ stage: 2, fraud, raw: [12_799_999, 0, 0, 0] });
      right(s);
      return s.letters;
    };
    expect(run(0)).not.toContain('conscience');
    expect(run(1)).toContain('conscience');
  });

  test('다음 선거에서는 처음부터 다시 온다', () => {
    const s = game({ raw: [1249, 0, 0, 0] });
    right(s);
    s.phase = 'ended';
    nextElection(s, rng);
    s.raw = [1249, 0, 0, 0];
    right(s);
    expect(s.letters).toEqual(['demon1']);
  });
});

describe('선택', () => {
  test('마왕을 받아들이면 보이는 표만 바뀌고 뒷돈을 받는다', () => {
    const s = game({ letters: ['demon1'], arrived: ['demon1'], raw: [1000, 500, 400, 100] });
    expect(choicesFor(s, 'demon1')).toEqual(['accept', 'refuse']);
    expect(bribeAmount(s)).toBe(200);
    expect(answer(s, 'demon1', 'accept')).toBe(true);
    expect(s).toMatchObject({ fraud: 1, gold: 200, raw: [1000, 500, 400, 100], letters: [], heat: 0 });
    expect(shownVotes(s)).toEqual([930, 598, 372, 100]);

    const rich = game();
    rich.staff.golem = 5;
    expect(bribeAmount(rich)).toBeCloseTo(baseRate(rich) * 600);
  });

  test('교회를 받아들이면 열기가 천천히 식는다', () => {
    const s = game({ letters: ['church1'], arrived: ['church1'], heat: 50, sinceCorrect: 2 });
    expect(coolRate(s)).toBe(5);
    answer(s, 'church1', 'accept');
    expect(s.faith).toBe(1);
    expect(s.gold).toBe(0);
    expect(coolRate(s)).toBeCloseTo(4.25);
    tick(s, 2);
    expect(s.heat).toBeCloseTo(41.5);
    s.faith = 4;
    expect(coolRate(s)).toBeCloseTo(2);
  });

  test('신앙은 오른 뒤에 세는 표만 바꾼다', () => {
    const s = game({ letters: ['church1'], arrived: ['church1'], raw: [440, 260, 220, 80] });
    s.staff.golem = 1;
    answer(s, 'church1', 'accept');
    expect(s.raw).toEqual([440, 260, 220, 80]);
    tick(s, 100);
    const added = sum(s.raw) - 1000;
    expect((s.raw[2] - 220) / added).toBeCloseTo(0.27);
    expect((s.raw[0] - 440) / added).toBeCloseTo(0.39);
  });

  test.each(['demon1', 'church1'] as const)('%s를 거절하면 열기가 100이 된다', (id) => {
    const s = game({ letters: [id], arrived: [id], heat: 10, sinceCorrect: 30 });
    answer(s, id, 'refuse');
    expect(s).toMatchObject({ heat: 100, fraud: 0, faith: 0, gold: 0 });
    tick(s, 1);
    expect(s.heat).toBe(100);
  });

  test('두 번 답하거나 없는 선택을 할 수 없다', () => {
    const s = game({ letters: ['demon1'], arrived: ['demon1'] });
    expect(answer(s, 'church1', 'accept')).toBe(false);
    expect(answer(s, 'demon1', 'burn')).toBe(false);
    expect(answer(s, 'demon1', 'accept')).toBe(true);
    expect(answer(s, 'demon1', 'accept')).toBe(false);
    expect(s.fraud).toBe(1);
  });

  test('양심 사건: 되돌리기, 모른 척, 태우기', () => {
    const at = (choice: ChoiceId) => {
      const s = game({ stage: 2, fraud: 3, letters: ['conscience'], arrived: ['conscience'] });
      expect(choicesFor(s, 'conscience')).toEqual(['restore', 'ignore', 'burn']);
      expect(answer(s, 'conscience', choice)).toBe(true);
      return [s.fraud, s.gold];
    };
    expect(at('restore')).toEqual([0, 0]);
    expect(at('ignore')).toEqual([3, 0]);
    expect(at('burn')).toEqual([4, 200]);
  });

  test('결과 화면에서도 답할 수 있고, 그냥 넘기면 보상 없는 거절이다', () => {
    const s = game();
    s.staff.office = 60;
    tick(s, 1000);
    expect(s.letters).toEqual(['demon1', 'church1']);
    expect(answer(s, 'demon1', 'accept')).toBe(true);
    const { gold, heat } = s;
    advance(s, rng);
    expect(s).toMatchObject({ letters: [], fraud: 1, faith: 0, gold, heat });
  });
});

test('선택의 모든 조합이 설계서의 당선 표와 맞는다', () => {
  const ids: EventId[] = ['demon1', 'demon2', 'demon3', 'demon4', 'church1', 'church2', 'church3', 'church4'];
  const endings = new Set<string>();
  for (let mask = 0; mask < 256; mask++) {
    for (const last of ['restore', 'ignore', 'burn'] as const) {
      const s = game();
      s.staff.office = 45;
      for (let guard = 0; s.phase !== 'ended'; guard++) {
        if (guard > 5000) throw new Error('끝나지 않음');
        // 단계 크기에 맞춰 약 1%씩 센다
        const share = BALANCE.stages[s.stage].votes / 100;
        tick(s, Math.max(0.1, share / baseRate(s)));
        for (const id of [...s.letters]) {
          answer(s, id, id === 'conscience' ? last : mask & (1 << ids.indexOf(id)) ? 'accept' : 'refuse');
        }
        if (s.phase === 'stageDone') advance(s, rng);
        s.heat = 0;
        s.staff.office = s.stage === 2 ? 60 : 45;
      }
      const [ending] = s.endings;
      const where = `faith ${s.faith} fraud ${s.fraud}`;
      endings.add(ending!);
      if (s.fraud >= 4 && s.faith >= 4) expect(ending, where).toBe('void');
      else if (s.fraud >= 3) expect(ending, where).toBe('demon');
      else if (s.fraud <= 1 && s.faith >= 3) expect(ending, where).toBe('pope');
      else if (s.faith === 0) expect(ending, where).toBe('hero');
    }
  }
  expect([...endings].sort()).toEqual(['demon', 'hero', 'pope', 'void']);
}, 60_000);

describe('기다리다 돌아가는 손님', () => {
  const waiting = (letters: EventId[]) => {
    const s = newGame(seeded(1));
    Object.assign(s, { letters: [...letters], arrived: [...letters], gold: 7, heat: 40 });
    return s;
  };
  test('30초 동안 답하지 않으면 아무 효과 없이 사라진다', () => {
    const s = waiting(['demon1']);
    expect(waitForAnswer(s, 29.9)).toBeNull();
    expect(s.letters).toEqual(['demon1']);
    expect(waitForAnswer(s, 0.1)).toBe('demon1');
    expect(s).toMatchObject({ letters: [], arrived: ['demon1'], gold: 7, heat: 40, fraud: 0, faith: 0 });
    expect(s.days.today.events).toEqual([]);
    expect(waitForAnswer(s, 100)).toBeNull();
  });
  test('여러 통이면 앞의 것부터 저마다 30초', () => {
    const s = waiting(['demon1', 'church1']);
    expect(waitForAnswer(s, 30)).toBe('demon1');
    expect(waitForAnswer(s, 29)).toBeNull();
    expect(waitForAnswer(s, 1)).toBe('church1');
  });
  test('답하면 다음 편지는 처음부터 기다린다', () => {
    const s = waiting(['demon1', 'church1']);
    waitForAnswer(s, 25);
    answer(s, 'demon1', 'refuse');
    expect(waitForAnswer(s, 25)).toBeNull();
    expect(s.letters).toEqual(['church1']);
  });
  test('자리를 비운 동안에는 사라지지 않고, 돌아오면 다시 30초', () => {
    const s = waiting(['demon1']);
    waitForAnswer(s, 25);
    applyOffline(s, 3600);
    expect(waitForAnswer(s, 29)).toBeNull();
    expect(s.letters).toEqual(['demon1']);
  });
  test('결과 화면에서는 기다려 준다', () => {
    const s = waiting(['demon1']);
    s.phase = 'stageDone';
    expect(waitForAnswer(s, 60)).toBeNull();
    expect(s.letters).toEqual(['demon1']);
  });
});
