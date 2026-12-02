# 작업 메모: 기획서 결정 반영 (에르핀의 모험 프로토타입)

## 기준

- 기준 문서: `trickcal/4-game-spec.md` (에르핀의 모험 기획서). 규칙이 이 문서와 다르면 문서를 따른다.
- 대상 코드: `trickcal/prototype/` (데이터는 `trickcal/prototype/data/`)
- 이번에 정한 것
  - 시너지 파티 ②는 기획서 구성(에르핀(왕도), 우이, 모모, 란, 비비, 셰럼)으로 맞춘다.
  - 구간별 적 구성은 6구간을 각각 만들고 데이터 테이블로 옮긴다.
  - 엘다인 특별 보스는 뺀다. 엘다인도 다른 사도와 같은 일반 후보로 나온다.
  - T3(상점·코인·스펠·아티팩트 설정)는 남긴다.
  - 도전 업적은 첫 완주만 남긴다.
  - 모드 이름은 순한맛(기본)과 매운맛(무한)으로 한다.
  - 보스전은 고른 사도와 싸운다.
  - 보스 강함 단계(★1~★3)는 사도와 상관없는 난이도 조절값으로 둔다.
  - 딜 미터기는 그 판 전체 합계로 보여 주고, 받은 피해량에 보호막으로 막은 피해를 넣는다.

## 할 일

### 1. 시너지 파티 ②를 기획서 구성으로 맞춘다

- 파일: `trickcal/prototype/data/combat-content.json` → `config.R0.parties` 중 `id: "sp-supply"`
- 기획서 구성: 에르핀(왕도), 우이, 모모, 란, 비비, 셰럼 (순수 4 · 활발 2)
- 지금: `core` 우이·뮤트·모모, `oneOf` 란·스패럿
- 바꿀 값: `core` = ["우이", "모모", "비비", "셰럼"], `oneOf` = ["란"]
  - `game.js`의 `r0Progress`가 `total = 2 + core.length`로 계산해서 `oneOf`에 한 자리가 있다고 가정한다. 그래서 다섯 명을 모두 `core`에 넣지 말고 4 + 1로 나눈다.
- `name`, `idea`, `why` 문구도 위 구성에 맞게 고친다. 보여 주려는 것: 마력 난타를 오래 돌리는 SP.

### 2. 구간별 적 구성을 6구간 각각 만들고 데이터 테이블로 옮긴다

- 지금: `game.js`의 `ENCOUNTERS`에 3개만 있다. 그래서 4~6구간은 3구간 구성을 다시 쓴다. 적은 `game.js`의 `MONSTERS`에 들어 있다.
- 할 것
  - `combat-content.json`에 구간 테이블을 추가한다. 한 행은 구간 하나이고, 열은 구간 번호, 일반 전투 적 구성(packs), 보스전 동행 적(adds), 보스 모델(boss)이다.
  - 적 테이블을 추가한다. 한 행은 적 하나이고, 열은 적 ID, 이름, 성격, 역할, 열, 체력, 공격, 방어, 공격 속도, 스킬이다. `MONSTERS`를 그대로 옮긴다.
  - 1~6구간을 각각 채운다. 1구간은 약하게 구성하고(지금 `firstStageMult` 0.55 유지), 구간이 오를수록 적 구성으로 난이도를 올린다.
  - `game.js`는 하드코딩 대신 두 테이블을 읽게 바꾼다.
- 적은 사도 데이터를 재사용하지 않는 지금 원칙을 유지한다.

### 3. 엘다인 특별 보스를 뺀다

- 엘다인도 따로 다루지 않고 다른 사도와 같은 일반 후보로 나오게 한다.
- `game.js`
  - `NORMAL_UNITS`가 지금 엘다인을 빼고 있다(`!u.eldain`). 엘다인도 후보 풀에 들어가게 바꾼다. `hostOnly`는 계속 뺀다.
  - `rollBossChoices`의 엘다인 교체 블록(`eldainRate`로 후보 한 자리를 ★3 엘다인으로 바꾸는 부분)을 지운다.
  - `bossMult`, `bossGrade`의 엘다인 가산(`eldain.mult`, `gradeBonus`)을 지운다.
- `combat-content.json`: `config.T2.eldain`을 지운다.
- 업적 `eldain`(엘다인 영입)은 7번에서 지운다.

### 4. 보스전을 고른 사도와 싸우게 한다

- 지금: `buildEnemyTeam`의 보스전은 구간별 보스 몬스터(`ENCOUNTERS[].boss`)가 나오고, 고른 사도는 강함 단계만 반영된다.
- 바꿀 것: 보스 자리에 고른 사도(`run.chosenBoss.id`)를 적 편으로 세운다. 그 사도의 스탯과 스킬을 그대로 쓰고, 체력·공격에 보스 배율(T6 `bossHpBase`, `bossHpPerMember`, `bossAtkBase`, `bossAtkPerMember`, `tierMult`)을 곱한다. 동행 적(`adds`)은 구간 테이블에서 그대로 가져온다.
- 지금 코드는 "사도 데이터를 적으로 재사용하지 않는다"는 원칙으로 막아 두었다. 보스전에 한해 이 원칙을 푼다. 일반 전투 적은 계속 몬스터만 쓴다.
- `verify-pve.cjs`의 `assert(win.B.every(u=>u.monster))`, `assert(!win.B.some(u=>u.id===r.chosenBoss.id))`는 보스전 기준에 맞게 고친다.

### 5. 보스 강함 단계를 난이도 조절값으로 둔다

- 지금처럼 ★1~★3을 후보마다 붙이되, 사도의 강함이 아니라 난이도 조절값이라는 점을 분명히 한다. 값(T2 `tierWeights`, T6 `tierMult`, `tierGrade`)은 구간마다 보스가 지나치게 세거나 약하지 않은 정도로 맞춘다. 승률이 높은 것 자체는 문제가 아니다.

### 6. 딜 미터기를 그 판 전체 합계로 바꾸고, 보호막을 받은 피해량에 넣는다

- 지금: `index.html`의 「전투 기여도」는 전투 하나(`bt.A`)의 값만 보여 준다.
- 바꿀 것
  - 판 결과 화면에 그 판의 모든 전투(일반 전투, 보스전)를 합친 값을 보여 준다. 사도별로 누적하고, 도중에 들어온 동료는 들어온 뒤의 전투만 합친다. 교체로 빠진 동료도 판 결과에 남긴다.
  - 받은 피해량에 보호막으로 막은 피해를 더한다. 지금은 `game.js`에서 `target.metrics.taken += previousHp - target.hp`로 체력이 실제로 깎인 만큼만 센다(468, 620행 부근).
  - 전투가 끝날 때 보는 전투 하나의 기여도는 남겨도 된다.

### 7. 도전 업적은 첫 완주만 남긴다

- `combat-content.json` `config.T7`에서 `star3`(강자 영입), `eldain`(엘다인 영입)을 지운다. `clear`(첫 완주)는 남긴다.
- `game.js` `recruit`에서 두 업적을 추가하는 줄(`run.achievements.add('star3')`, `run.achievements.add('eldain')`)을 지운다.

### 8. 모드 이름을 순한맛과 매운맛으로 바꾼다

- 기본 6구간 모드는 순한맛, 무한 모드는 매운맛이다. 화면에 보이는 이름만 바꾸고 동작은 그대로 둔다.

## 건드리지 않을 것

- T3(상점·코인·스펠·아티팩트 설정): 남겨 둔다.

## 확인

1. `node trickcal/prototype/data/build-browser-data.cjs`
2. `node trickcal/prototype/data/verify-data.cjs`
3. `node trickcal/prototype/verify-pve.cjs`
4. 브라우저 확인
   - 순한맛 후보에 목록 사도가 매 구간 1명 이상 나오는지
   - 엘다인이 일반 후보로 섞여 나오는지
   - 4~6구간의 적 구성이 서로 다른지
- 끝나면 `trickcal/prototype/data/README.md`의 "사도 24명"을 지금 숫자(60명)로 고치고, 새 테이블 두 개(구간, 적)를 목록에 추가한다.
