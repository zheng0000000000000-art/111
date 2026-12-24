# 이세계 개표소 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 이세계의 첫 선거를 개표하는 웹 인크리멘탈 게임을, 첫 분류부터 네 가지 엔딩까지 플레이할 수 있게 만든다.

**Architecture:** 규칙은 `src/core`의 순수한 상태 함수로 두고, 시간(dt)과 난수(rng)를 인자로 받는다. `src/ui`는 상태를 HTML로 그리고 입력을 core 함수로 넘기며, `src/art`는 전경과 창구를 캔버스에 그린다. `src/main.ts`만 시계, 저장소, 화면을 연결한다.

**Tech Stack:** TypeScript, Vite, Vitest, Galmuri(npm). 화면 확인은 설치되어 있는 Playwright를 쓴다.

**Spec:** `docs/superpowers/specs/2026-12-24-isekai-vote-count-design.md`

## Global Constraints

- 모든 파일은 `game/` 아래에 두고, 그 밖의 파일을 참조하지 않는다 (새 저장소로 그대로 옮길 수 있어야 한다).
- 실행 의존성은 `galmuri`뿐이다. 화면 프레임워크와 게임 엔진은 쓰지 않는다.
- `src/core`는 DOM, `Date`, `Math.random`을 쓰지 않는다.
- 수치는 `src/core/balance.ts`, 화면 문구는 `src/text/ko.ts`에만 둔다.
- Vite `base: './'`. 실행 중 외부 네트워크 요청이 없어야 한다.
- 후보 순서는 언제나 `0 용사, 1 마왕, 2 교황, 3 무효`.
- 실제 정당, 정치인, 선거, 종교의 이름과 상징을 쓰지 않는다. 시안 코드를 복사하지 않는다.
- 글자는 13px 이상, 누르는 곳은 44px 이상. 폭 360px에서 가로로 넘치지 않는다.

## Review Focus

1. 탭을 두 개 열어 둔 경우: 오래된 탭이 새 진행을 덮어쓰지 않는다 → Task 8.
2. 저장 가져오기 칸에 숫자를 치거나 숫자키를 누르고 있는 경우: 용지가 분류되지 않는다 → Task 7.
3. 값이 망가진 저장(음수, NaN, 없는 칸)을 가져온 경우: 거절하고 지금 진행을 지킨다 → Task 5.
4. 용지를 끄는 도중 두 번째 손가락, 창 크기 변경, 취소가 일어난 경우: 용지가 제자리로 돌아오고 계속 플레이된다 → Task 7.
5. 단계가 끝난 순간 분류·구매·다음 버튼을 연타한 경우: 표가 넘치거나 단계를 건너뛰지 않는다 → Task 2.

## File Structure

| 파일 (`game/` 기준) | 책임 |
| --- | --- |
| `src/core/types.ts` | 상태와 공용 타입 |
| `src/core/balance.ts` | 모든 수치 |
| `src/core/election.ts` | 지지율, 용지 생성, 바꿔치기, 당선자 |
| `src/core/events.ts` | 특수 사건의 도착, 선택, 효과 |
| `src/core/engine.ts` | 분류, 열기, 직원, 단계, 다음 선거 |
| `src/core/achievements.ts` | 도장 16개의 조건과 진행도 |
| `src/core/offline.ts` | 자리를 비운 동안의 계산 |
| `src/core/save.ts` | 저장 문자열 변환과 검증 |
| `src/text/ko.ts`, `src/text/format.ts` | 문구, 큰 수 표기 |
| `src/ui/*.ts`, `src/ui/style.css` | 책상, 상점, 창구 정보, 창 |
| `src/art/*.ts` | 종족, 전경, 창구 그림 |
| `src/audio/sfx.ts` | 효과음 |
| `src/main.ts` | 시계, 저장소, 화면 연결 |
| `sim/run.ts` | 밸런스 시뮬레이터 |
| `e2e/play.mjs` | 실제 브라우저 확인 |

---

### Task 1: 프로젝트와 선거 규칙

**Files:**
- Create: `game/package.json`, `game/tsconfig.json` (strict), `game/vite.config.ts`, `game/.gitignore`, `game/index.html`, `game/src/core/{types,balance,election}.ts`
- Test: `game/tests/election.test.ts`

**Interfaces:**
- Produces:

```ts
type Slot = 0|1|2|3; type Candidate = 0|1|2; type Rng = () => number;
type StaffId = 'goblin'|'golem'|'circle'|'office';
type RaceId = 'human'|'orc'|'slime'|'elf'|'ghost'|'dragon';
type SpecialId = 'slime'|'ghost'|'dragon';
type EndingId = 'hero'|'demon'|'pope'|'void';
type EventId = 'demon1'|'church1'|'demon2'|'church2'|'demon3'|'church3'|'demon4'|'church4'|'conscience';
type Four = [number,number,number,number]; type Support = [number,number,number];
interface Ballot { answer: Slot; marks: Candidate[]; special: SpecialId|null }
interface GameState {
  version: 1; phase: 'counting'|'stageDone'|'ended'; stage: 0|1|2;
  gold: number; raw: Four; rawTotals: Four;          // 바꿔치기 전의 진짜 표. rawTotals = 끝난 단계의 합
  faith: number; fraud: number;                      // 신앙 0~4, 검은손 0~5
  letters: EventId[]; arrived: EventId[];            // 답을 기다리는 편지, 이번 선거에 도착한 사건
  staff: Record<StaffId, number>; bundle: number;    // bundle = 구매 횟수
  heat: number; sinceCorrect: number; lock: number;
  race: RaceId; boxLeft: number; ballot: Ballot;
  stats: { sorted: number; streak: number; invalid: number;
           special: Record<SpecialId, number>; heatFull: number };
  stamps: string[]; endings: EndingId[]; tutorial: 0|1|2|3;
}
// election.ts
supportFor(faith: number): Support                   // [.44-.05f, .26, .22+.05f]
applyFraud(raw: Four, fraud: number): Four          // 정수 입력이면 정수 출력, 합계 유지
rollBallot(rng: Rng, support: Support, race: RaceId): Ballot
nextRace(rng: Rng, stage: 0|1|2, current: RaceId|null): RaceId
winnerOf(shown: Four): Candidate
endingOf(rawTotals: Four, faith: number, fraud: number): EndingId
```

`balance.ts`는 스펙 5장의 표를 그대로 담은 `BALANCE` 상수 하나를 내보낸다: `stages[].{votes,races}`, `staff[id].{rate,cost,growth,stage}`, `bundle.{cost,growth}`, `milestones [10,25,50]`, `heat.{perSort 8, perSpecial 50, delay 2, cool 5, bonus 2}`, `special.{chance .15, multiplier 10}`, `lock .4`, `boxSize 12`, `invalid .08`, `support [.44,.26,.22]`, `faithStep .05`, `fraudStep .07`, `prayer .15`, `bribe.{seconds 600,min 200}`, `events[].{id,stage,at}`(스펙 5.6.1 표), `stampBonus .04`, `endingMultiplier 2`, `offline.{rate .5, maxSeconds 28800, reportSeconds 60}`.

- [ ] **Step 1:** 프로젝트를 만든다. 스크립트: `dev`, `build`(`tsc --noEmit && vite build`), `test`(`vitest run`), `sim`. TypeScript를 바로 실행할 수 있게 `sim`은 `vite-node` 없이 `node --experimental-strip-types sim/run.ts`를 쓰고, core의 상대 import에는 `.ts` 확장자를 붙인다.
- [ ] **Step 2: 실패하는 테스트를 쓴다.** 씨앗 있는 난수 `seeded(n)`을 `tests/helpers.ts`에 둔다.

```ts
test('신앙이 민심을 바꾼다', () => { expect(supportFor(0)).toEqual([.44,.26,.22]); /* faith 3: toBeCloseTo .29, .26, .37 */ });
test('바꿔치기는 합계를 지킨다', () => { expect(applyFraud([100,50,100,10],3)).toEqual([79,92,79,10]); expect(applyFraud([7,0,3,0],0)).toEqual([7,0,3,0]); /* 임의의 정수 표 500개 × fraud 0~5: 합계 같음, 모두 0 이상의 정수 */ });
test('감시단 엔딩', () => { expect(endingOf([9,1,1,0],4,4)).toBe('void'); expect(endingOf([9,1,1,0],4,3)).not.toBe('void'); expect(endingOf([9,1,1,0],0,0)).toBe('hero') });
test('용지의 도장과 정답이 맞는다', () => /* 2,000장 */ expect(b.marks.length===1 ? b.answer===b.marks[0] : b.answer===3 && [0,2].includes(b.marks.length)).toBe(true));
test('특별한 표는 그 종족에게서만 약 15%', () => { /* slime 5,000장: .13~.17, special==='slime'; orc: 항상 null */ });
test('종족은 단계에 맞고 연달아 같지 않다', () => { /* 단계별 200번: stages[i].races에 포함, current와 다름 */ });
test('동점이면 용사, 교황, 마왕 순', () => { expect(winnerOf([5,5,5,0])).toBe(0); expect(winnerOf([4,5,5,0])).toBe(2) });
```

- [ ] **Step 3:** `cd game && npm test` → 함수가 없어 FAIL.
- [ ] **Step 4:** `election.ts`를 구현한다. `applyFraud`는 후보마다 `내림(표 × .07 × fraud)`을 마왕에게 옮긴다. 무효 용지는 절반이 도장 없음, 절반이 서로 다른 두 칸이다.
- [ ] **Step 5:** `npm test`, `npm run build` → PASS. 커밋 `게임 프로젝트와 선거 규칙 추가`.

### Task 2: 분류, 열기, 직원, 단계

**Files:**
- Create: `game/src/core/engine.ts`
- Test: `game/tests/engine.test.ts`

**Interfaces:**
- Consumes: Task 1의 타입, `BALANCE`, election 함수.
- Produces (모두 `state`를 직접 바꾼다):

```ts
newGame(rng: Rng): GameState
sortBallot(s: GameState, slot: Slot, rng: Rng): { kind:'ignored'|'wrong' } | { kind:'correct'; votes: number; gold: number; special: SpecialId|null }
tick(s: GameState, dt: number): void
bundleSize(s): number; staffRate(s, id): number      // 보너스 전, 종류별 초당 표
baseRate(s): number                                  // 도장·엔딩 보너스 포함, 열기 제외
heatMultiplier(s): number
costOf(s, id: StaffId|'bundle'): number              // 올림한 정수
isUnlocked(s, id): boolean; buy(s, id): boolean
shownVotes(s): Four; shownTotals(s): Four          // 바꿔치기 적용. shownTotals는 끝난 단계와 지금 단계의 합
counted(s): number; progress(s): number              // progress는 0~1
advance(s, rng): boolean                             // stageDone에서 다음 단계 또는 ended
nextElection(s, rng): boolean
```

`baseRate = Σ staffRate × (1 + .04 × stamps.length) × 2^min(2, endings.length)`. 첫 선거 중에는 `endings`가 비어 있으므로 1배다. 세 번째 엔딩 뒤에도 최대 4배로 둔다.

- [ ] **Step 1: 실패하는 테스트를 쓴다.** 이름과 핵심 단언:

```ts
'맞으면 묶음만큼 표와 금화'      // bundle 2 → raw 합 4, gold +4, sorted 1, heat 8
'틀리면 0.4초 잠기고 열기와 금화는 그대로' // wrong → 바로 다시 넣으면 ignored → tick(.4) 뒤 correct; streak 0
'12묶음마다 종족이 바뀐다'
'특별한 표는 큰 쪽을 준다'        // 직원 0, bundle 0 → gold 10; baseRate 100 → gold 1000; heat +50; votes는 묶음 크기
'열기는 2초 뒤부터 초당 5씩 식는다' // heat 100: tick(2)→100, tick(1)→95; tick(3) 한 번도 95; 0 아래로 안 감
'열기 100이면 3배'               // goblin 2, heat 100, tick(1) → 3표, gold +3
'보유 수 10, 25, 50에서 2배'      // staffRate goblin 9→4.5, 10→10, 25→50, 50→200
'비용'                          // goblin 20, 1개 뒤 26; bundle 100 → 1000
'잠긴 직원은 못 산다'             // stage 0 circle → false, gold 그대로
'도장과 엔딩 보너스를 곱한다'      // golem 1, stamps 5개, endings 1개 → 4*1.2*2 = 9.6; endings 3개 → 19.2
'단계 끝: 합계가 정확히 표 수'     // 0.1초·7초 간격, fraud 0·3 모두 raw 합과 shownVotes 합 === 5000, 모두 0 이상의 정수, phase stageDone, 넘은 금화 없음
'끝난 뒤에는 아무것도 안 바뀐다'   // stageDone에서 sortBallot ignored, buy false, tick 무변화
'다음 단계는 한 번만'             // advance true → stage 1, raw 0, gold·staff 유지; 곧바로 다시 부르면 false
'왕국이 끝나면 결과, 그다음 엔딩'  // stageDone → advance → ended, endings에 endingOf 추가(중복 없음), rawTotals 합 16,305,000
'다음 선거'                      // counting에서 false; ended에서 stamps·endings·stats 누적은 유지, faith·fraud·letters·arrived 포함 나머지 초기화
```

- [ ] **Step 2:** `npm test -- engine` → FAIL.
- [ ] **Step 3:** 구현한다. 진행 중의 `raw`는 소수를 허용하고, `shownVotes`가 내림한 뒤 바꿔치기를 적용한다. 단계가 끝날 때 내림한 뒤 소수 부분이 큰 순서로 1씩 더해 합계를 맞춘다. `tick`은 식기 시작하는 시점과 0에 닿는 시점을 넘는 긴 dt도 정확히 처리하도록 0.1초 이하로 나눠 계산한다.
- [ ] **Step 4:** `npm test` → PASS. 커밋 `분류, 열기, 직원, 단계 규칙 추가`.

### Task 3: 도장판

**Files:**
- Create: `game/src/core/achievements.ts`
- Modify: `game/src/core/engine.ts` (`sortBallot`, `tick`, `buy`, `advance` 끝에서 확인)
- Test: `game/tests/achievements.test.ts`

**Interfaces:**
- Produces:

```ts
interface Achievement { id: string; group: 'hand'|'heat'|'special'|'staff'|'election'; goal: number; progress(s: GameState): number; hiddenUntilStage: 0|1|2 }
ACHIEVEMENTS: readonly Achievement[]   // 스펙 5.7 표의 순서로 16개
awardStamps(s: GameState): string[]    // 새로 찍힌 id
```

id 순서: `first, hundred, thousand, streak, invalid, heat, heatHold, slime, ghost, dragon, goblin, golem, circle, office, fief, allEndings`. `hiddenUntilStage`는 ghost·circle 1, dragon·office 2, 나머지 0.

- [ ] **Step 1: 실패하는 테스트를 쓴다.** 16개 각각을 조건 바로 아래(안 찍힘)와 조건 값(찍힘)으로 `test.each` 확인한다. 추가로:

```ts
'한 번 찍힌 도장은 다시 찍히지 않는다'
'다음 선거에도 횟수가 이어진다'      // sorted 60에서 다음 선거 → 40장 더 → hundred
'열기 유지는 끊기면 처음부터'       // 100으로 59초, 95로 떨어짐, 다시 59초 → 없음; 60초 연속 → heatHold
'영지 개표가 끝나면 fief가 찍힌다'   // 마을 끝에서는 안 찍힘
```

- [ ] **Step 2:** `npm test -- achievements` → FAIL.
- [ ] **Step 3:** 구현한다. 되돌아갈 수 있는 값(직원 수, 연속, 유지 시간)은 이룬 순간 도장으로 남는다. engine과 순환 import가 생기지 않게 achievements는 types와 balance만 가져온다.
- [ ] **Step 4:** `npm test` → PASS. 커밋 `도장판 업적 추가`.

### Task 4: 특수 사건

**Files:**
- Create: `game/src/core/events.ts`
- Modify: `game/src/core/engine.ts` (표가 늘어난 뒤 도착 확인, `tick`의 식는 속도)
- Test: `game/tests/events.test.ts`

**Interfaces:**
- Produces:

```ts
type ChoiceId = 'accept'|'refuse'|'restore'|'ignore'|'burn';
arriveEvents(s: GameState): EventId[]                 // 지금 개표율까지의 사건을 letters 끝에 넣는다
choicesFor(s: GameState, id: EventId): ChoiceId[]     // conscience는 restore, ignore, burn
bribeAmount(s: GameState): number                     // max(200, baseRate × 600)
answer(s: GameState, id: EventId, choice: ChoiceId): boolean   // letters에 없거나 고를 수 없으면 false
coolRate(s: GameState): number                        // 5 × (1 - .15 × faith)
```

- [ ] **Step 1: 실패하는 테스트를 쓴다.**

```ts
'개표율에 닿으면 한 번만 도착한다'   // 마을 25% → demon1; 더 세도 다시 안 옴; 한 번에 0→100%면 순서대로 모두
'받아들이면'   // demon: fraud 1, gold +max(200, rate*600), 표시 표만 바뀌고 raw 그대로; church: faith 1, coolRate 4.25
'거절하면 열기 100'
'두 번 답할 수 없다'
'신앙은 오른 뒤의 표만 바꾼다'
'양심 사건은 fraud가 1 이상일 때만'  // 80% 순간 fraud 0이면 오지 않음. restore → fraud 0, ignore → 그대로, burn → +1과 보상
'결과 화면에서도 답할 수 있고, 넘기면 거절로 끝난다'  // stageDone에서 answer true; advance 뒤 letters 빈 배열, heat·gold 보상 없음
'스펙 5.6의 당선 표'   // church 4건 × demon 4건 수락 여부 256조합 × 마지막 사건 선택, 직원만으로 끝까지. fraud 0~2·faith 0 → hero; fraud≥3 → demon; faith≥3·fraud≤1 → pope; fraud≥4·faith 4 → void
```

- [ ] **Step 2:** `npm test -- events` → FAIL.
- [ ] **Step 3:** 구현한다. 긴 dt에서도 도착 순서를 지키도록 `tick`의 0.1초 조각마다 확인한다. 256조합 테스트는 직원 수를 크게 넣어 빠르게 끝낸다. 식는 속도를 신앙이 줄인 뒤에도 0.1초 조각 계산이 맞는지 Task 2의 열기 테스트를 다시 돌린다.
- [ ] **Step 4:** `npm test` → PASS. 커밋 `특수 사건과 엔딩 분기 추가`.

### Task 5: 자리 비움과 저장

**Files:**
- Create: `game/src/core/{offline,save}.ts`
- Test: `game/tests/{offline,save}.test.ts`

**Interfaces:**
- Produces:

```ts
applyOffline(s: GameState, seconds: number): { seconds: number; votes: number; gold: number; report: boolean }
interface SaveFile { state: GameState; savedAt: number; settings: Settings }
interface Settings { sound: boolean; reduceMotion: boolean|null }   // null = 시스템 설정
encodeSave(f: SaveFile): string                 // JSON. 열기는 0으로 저장
decodeSave(text: string): SaveFile | null       // 조금이라도 이상하면 null
```

- [ ] **Step 1: 실패하는 테스트를 쓴다.**

```ts
'50% 속도, 열기 무시'      // golem 1, heat 100, 100초 → 200표, 금화 +200, heat 0
'최대 8시간'              // 100시간 === 8시간
'남은 표를 넘지 않는다'     // 끝나면 stageDone, 합계 정확, 다음 단계로 넘어가지 않음, 지나친 사건은 letters에 있음
'시계가 거꾸로면 0'        // -500 → votes 0; NaN → 0
'1분부터 알린다'          // 59 → report false, 60 → true; 센 표가 0이면 false
'저장했다가 읽으면 같다'    // heat만 0
'망가진 저장은 거절한다'    // test.each: '', '{', '{}', version 2, gold -1, gold null, raw 3칸, raw 합이 단계 표 수 초과, faith 5, 모르는 letter, stage 5, staff 빠짐, staff 1.5, 모르는 stamp, 모르는 race, ballot 없음 → null
```

- [ ] **Step 2:** `npm test -- offline save` → FAIL.
- [ ] **Step 3:** 구현한다. `decodeSave`는 모든 칸을 타입과 범위까지 확인하고, 알려진 칸만 새 객체로 옮긴다. 단계 완료 처리는 engine의 것을 함께 쓴다.
- [ ] **Step 4:** `npm test` → PASS. 커밋 `자리 비움 계산과 저장 형식 추가`.

### Task 6: 밸런스 시뮬레이터

**Files:**
- Create: `game/sim/run.ts`, `game/sim/simulate.ts`
- Test: `game/tests/balance.test.ts`

**Interfaces:**
- Produces: `simulate(mode: 'active'|'normal'|'idle', seed: number, route: 'hero'|'demon'|'pope'): { stageMinutes: [number,number,number]; stamps: number }`

- [ ] **Step 1: 실패하는 테스트를 쓴다.** 플레이마다 씨앗 5개의 중앙값으로 확인한다: active 45~75분, normal 70~120분, idle ≤ normal × 2.2, normal의 첫 고용 ≤ 3분. 여기까지는 hero 경로(모두 거절)다. demon 경로의 active도 40분 이상이고, hero보다 빨라야 한다.
- [ ] **Step 2:** 실제 engine으로 0.25초씩 진행하는 `simulate`를 구현한다. active는 1.5초마다 정답, normal은 120초 중 60초만, idle은 처음 600초만 분류한다. 구매는 열려 있는 것 중 `늘어나는 초당 표 / 비용`이 가장 큰 것을 골라 살 수 있을 때까지 모은다. 묶음은 분류 중에만 후보에 넣는다.
- [ ] **Step 3:** `npm run sim`이 플레이별 단계 시간을 20회의 최소~최대로 출력한다. 1분 안에 끝나야 한다.
- [ ] **Step 4:** 기준을 벗어나면 `balance.ts`의 왕국 표 수를 먼저, 그다음 직원 비용을 조정한다. 바꾼 수치와 잰 시간은 스펙 5장과 10장의 표에도 고친다.
- [ ] **Step 5:** `npm test` → PASS. 커밋 `밸런스 시뮬레이터 추가`.

### Task 7: 책상 화면과 조작

**Files:**
- Create: `game/src/text/{ko,format}.ts`, `game/src/ui/{layout,desk,shop,info,dialogs}.ts`, `game/src/ui/style.css`, `game/src/main.ts`
- Test: `game/tests/format.test.ts`, `game/e2e/play.mjs`

**Interfaces:**
- Consumes: engine, achievements 전체.
- Produces:

```ts
formatNumber(n: number): string
interface Actions { sort(slot: Slot): void; buy(id: StaffId|'bundle'): void; advance(): void; nextElection(): void; answer(id: EventId, choice: ChoiceId): void }
mountUi(root: HTMLElement, actions: Actions): { render(s: GameState): void; onSort(r: SortResult, slot: Slot): void; stamped(ids: string[]): void; hallCanvas: HTMLCanvasElement; boothCanvas: HTMLCanvasElement }
```

(`SortResult`는 `sortBallot`의 반환 타입으로, engine에서 내보낸다.)

- [ ] **Step 1:** `format.test.ts`를 쓰고 통과시킨다: `0→'0'`, `9999.9→'9,999'`, `12345→'1.2만'`, `12340000→'1,234만'`, `123456789→'1.2억'`. 만 이상에서 앞자리가 100 미만이면 소수 한 자리(내림, `.0`은 생략), 이상이면 정수다.
- [ ] **Step 2:** 스펙 4장의 구도로 화면을 만든다. 배치와 색은 시안 캡처를 따른다. 상자·상점·도장판은 `button`이다. 도장판은 16칸과 진행도를, 잠긴 이름은 `???`를 보여준다. 단계 결과, 엔딩, 도장판, 설정은 `<dialog>`를 쓴다. 안내 문구 3개는 스펙 6장 그대로 쓴다. 편지는 책상 왼쪽 위의 버튼(남은 수 표시)이고, 누르면 사건 창이 열린다. 선택지마다 스펙의 효과와 실제로 받을 금액을 적는다. 판세는 창구 아래에 세 후보의 비율 막대로 보여준다. 결과 화면에 답하지 않은 편지가 있으면 넘기기 전에 알려준다.
- [ ] **Step 3:** 입력을 연결한다. 끌기는 Pointer Events로 처음 잡은 포인터만 따라가고, `pointercancel`·`blur`·`resize`에서 제자리로 돌린다. 숫자키는 `event.repeat`, 입력 칸에 초점이 있을 때, `dialog`가 열려 있을 때 무시한다. `render`는 용지가 바뀔 때만 용지를 새로 만들어, 끄는 도중 자동 개표가 진행되어도 끊기지 않는다.
- [ ] **Step 4:** `e2e/play.mjs`를 쓴다. `npm run build` 결과를 `vite preview`로 띄우고 확인한다. 각 줄이 하나의 검사다:
  - 끌기, 상자 누르기, 숫자키로 각각 한 장씩 맞게 분류된다.
  - 틀리면 용지가 남고 0.4초 뒤 다시 된다.
  - 금화 20에서 고블린을 고용하면 초당 표가 0보다 크다.
  - 편지를 열고 마왕의 제안을 받으면 금화가 늘고, 상자의 숫자가 바뀌며, 합계는 그대로다. 사건 창이 열려 있어도 자동 개표는 진행된다.
  - 숫자키를 누르고 있어도 한 장만 처리된다. 글자 입력 칸에서 누른 1은 분류하지 않는다.
  - 끄는 도중 `pointercancel`과 창 크기 변경이 일어나도 용지가 돌아오고 다음 분류가 된다.
  - 폭 360, 720, 1200에서 `scrollWidth <= innerWidth`이고 콘솔 오류가 없다.
- [ ] **Step 5:** `npm test && npm run build && node e2e/play.mjs` → 모두 통과. 세 폭의 화면을 캡처해 직접 본다. 커밋 `책상 화면과 조작 추가`.

### Task 8: 저장 연결과 설정

**Files:**
- Create: `game/src/storage.ts`, `game/src/ui/settings.ts`
- Modify: `game/src/main.ts`, `game/src/ui/dialogs.ts`, `game/e2e/play.mjs`
- Test: `game/tests/storage.test.ts`

**Interfaces:**
- Produces:

```ts
interface Store { getItem(k: string): string|null; setItem(k: string, v: string): void }
loadGame(store: Store|null): { file: SaveFile|null; notice: 'none'|'corrupt'|'unavailable' }
saveGame(store: Store|null, f: SaveFile): boolean
```

키: `isekai-vote:save`, 망가진 저장은 `isekai-vote:broken`, 탭 소유권은 `isekai-vote:owner`.

- [ ] **Step 1: 실패하는 테스트를 쓴다:** 정상 왕복, 망가진 저장은 `broken`에 원문을 보관하고 `corrupt`, 던지는 store와 null은 `unavailable`, 저장이 없으면 `none`.
- [ ] **Step 2:** 구현하고 PASS를 확인한다.
- [ ] **Step 3:** `main.ts`에 연결한다. 10초마다, `visibilitychange`(hidden)와 `pagehide`에서 저장한다. 시작할 때와 화면으로 돌아올 때 `applyOffline`을 적용하고, `report`면 결과 창을 띄운다. 프레임 간격이 1초를 넘으면 그 시간도 `applyOffline`으로 처리한다. 숨은 시간을 두 번 계산하지 않는다.
- [ ] **Step 4:** 탭 소유권: 시작한 탭이 `owner`에 자기 id를 쓴다. `storage` 이벤트로 다른 id를 보면 진행과 저장을 멈추고 "다른 탭에서 게임을 열었어요"와 `여기서 계속하기`(새로고침) 버튼을 보여준다.
- [ ] **Step 5:** 설정 창: 소리, 움직임 줄이기, 내보내기(텍스트와 복사 버튼), 가져오기(실패하면 이유를 보여주고 진행 유지), 처음부터 다시(두 번 확인).
- [ ] **Step 6:** `play.mjs`에 추가한다: 새로고침 뒤 진행 유지, `savedAt`을 1시간 전으로 바꾸면 결과 창, 망가진 저장이면 새 게임과 안내, 잘못된 가져오기 뒤 금화 그대로, 두 번째 탭을 열면 첫 탭이 멈추고 저장하지 않음.
- [ ] **Step 7:** 전부 통과하면 커밋 `저장, 자리 비움, 설정 연결`.

### Task 9: 전경과 창구 그림, 효과음

**Files:**
- Create: `game/src/art/{palette,pixel,races,hall,booth}.ts`, `game/src/audio/sfx.ts`
- Modify: `game/src/main.ts`, `game/src/ui/style.css`, `game/e2e/play.mjs`

**Interfaces:**
- Produces:

```ts
drawHall(c: CanvasRenderingContext2D, v: { w: number; h: number; time: number; stage: 0|1|2; staff: Record<StaffId,number>; heat: number; faith: number; fraud: number; still: boolean }): void
drawBooth(c: CanvasRenderingContext2D, v: { w: number; h: number; time: number; arrivedAt: number; visitor: RaceId|'imp'|'demonKing'|'nun'|'pope'; still: boolean }): void
createSfx(): { play(name: 'paper'|'stamp'|'hire'|'stage'): void; setEnabled(on: boolean): void }
```

- [ ] **Step 1:** 종족 6종(작은 몸, 창구용 큰 얼굴)과 직원 4종을 그린다. 전산팀은 이세계 책상에 놓인 낡은 컴퓨터와 회사원이다. 도트는 정수 배율로만 키운다.
- [ ] **Step 2:** 전경 배경 3종: 마을 회관(나무와 돌), 영주의 성(높은 창과 깃발), 왕궁 대강당(기둥과 붉은 융단). 직원은 고블린 24, 나머지 6까지 그린다.
- [ ] **Step 3:** 열기에 따라 동작 속도와 노을 밝기를 바꾸고, 100이면 종이를 날린다. `still`이면 움직임 없이 상태만 보인다.
- [ ] **Step 4:** 특별한 손님 4명(임프, 마왕, 수녀, 교황)을 그린다. 교회의 상징은 이세계의 '빛나는 눈송이'로 하고, 신앙이 오르면 전경 직원에게 그 표식이, 검은손이 오르면 투표함을 나르는 임프가 보인다. 답을 기다리는 편지가 있으면 그 손님이 창구에 있다. 엔딩 4개에 그림을 하나씩 넣는다. 스펙 5.6의 내용으로 문구를 쓴다.
- [ ] **Step 5:** 효과음은 WebAudio로 만들고, 첫 입력 뒤에만 `AudioContext`를 연다. 만들 수 없는 환경에서는 조용히 넘어간다.
- [ ] **Step 6:** 그리기는 초당 최대 15번이다. `play.mjs`에서 단계 3종 × 직원 많음/없음을 폭 360·1200으로 캡처해 직접 보고, 겹치거나 잘린 그림을 고친다. 콘솔 오류가 없어야 한다.
- [ ] **Step 7:** 커밋 `전경, 창구, 엔딩 그림과 효과음 추가`.

### Task 10: 끝까지 플레이 확인과 배포 파일

**Files:**
- Modify: `game/e2e/play.mjs`, `game/package.json`
- Create: `game/README.md`

- [ ] **Step 1:** `play.mjs`에 전체 흐름을 추가한다. 끝나기 직전의 저장을 넣어 실제 버튼으로 진행한다: 마을 결과 → 영지 → 왕국 → 엔딩 → 다음 선거. 다음 선거에서 도장이 남고 초당 생산이 2배인지 확인한다. 사건의 선택만으로 네 가지 엔딩에 각각 도달하고, 화면을 캡처한다.
- [ ] **Step 2:** 키보드만으로 분류, 고용, 단계 넘기기, 설정 열고 닫기가 되는지 확인한다.
- [ ] **Step 3:** 외부 요청이 없는지, 하위 폴더에서 열어도 되는지(`/sub/index.html`) 확인한다.
- [ ] **Step 4:** `npm run package`가 `dist`를 `isekai-vote-count.zip`으로 묶는다. `index.html`이 zip의 맨 위에 있어야 한다. zip은 커밋하지 않는다.
- [ ] **Step 5:** README에 실행, 테스트, 시뮬레이션, itch.io 올리는 방법, 글꼴 라이선스를 적는다.
- [ ] **Step 6:** `npm test && npm run build && node e2e/play.mjs && npm run sim`이 모두 통과하면 커밋 `전체 플레이 확인과 배포 파일 추가`.
