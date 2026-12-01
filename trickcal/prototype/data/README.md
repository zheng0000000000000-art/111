# 프로토타입 데이터 테이블

**2단계 완료:** `apostles.json`이 유일한 사도 데이터 원본입니다. `units.js`는 표를 읽어 전투 엔진에 전달하는 어댑터이며, 스킬·난이도·전투 판정은 변경하지 않았습니다.

## 테이블

- `apostles.json`: 프로토타입에 등록된 사도 60명. 기본 역할·성격·공격 타입, 저/고학년 효과 블록, 학년 1~6, 공식 노트 Lv.13 메모, 어사이드 A1~A3, 출처/구현 상태를 한 레코드에 보관합니다.
- `apostles.browser.js`: **자동 생성 파일**. 브라우저에서 JSON 데이터를 스크립트로 읽기 위한 미러입니다. 직접 편집하지 않습니다.
- `build-browser-data.cjs`: JSON에서 브라우저용 읽기 파일을 재생성합니다.
- `verify-data.cjs`: 60명 고유 ID·필수 필드·학년 해금 규칙·브라우저/Node 데이터 동일 여부를 검증합니다.

데이터 변경 시:

1. `apostles.json` 수정
2. `node trickcal/prototype/data/build-browser-data.cjs`
3. `node trickcal/prototype/data/verify-data.cjs`
4. `node trickcal/prototype/verify-pve.cjs`

브라우저는 `apostles.browser.js` → `units.js` → `game.js` 순서로 불러옵니다. Node는 `units.js`에서 JSON을 직접 불러옵니다.

## 데이터 해석 주의

| 필드 | 의미 | 신뢰도 |
|---|---|---|
| `officialMax` | 공식 노트에서 확인한 Lv.13 핵심 수치 요약 | 일부 확인 |
| `aside` | A1/A2/A3 효과와 팀 적용 범위 | 1차 확인·동작 일부 미구현 |
| `grades` | 1~6학년별 해금 및 개별 변경 기록 | 부분 확인 |
| `low`/`high`/`passive` | 현재 데모 엔진에서 실행하는 효과 블록 | **프로토타입 근사** |
| `stat` 및 기본 역할 스탯 | 데모 수치 | **실측 아님** |
| `growthMultiplier: null` | 학년별 성장값 미확인 | 추정값으로 대체 금지 |

`checked: false`는 인게임 실측 검증이 끝나지 않았음을 뜻합니다.

## 순차 전환 계획

1. **완료 — 테이블 분리:** 기존 60명 데이터와 학년·어사이드 기록 추출.
2. **완료 — 테이블 참조:** `units.js`를 얇은 어댑터로 변경하고, Node·브라우저가 동일한 JSON 기반 데이터를 사용함.
3. **다음 단계 — 규칙별 테이블:** 전투 스탯·스킬 세부 판정·어사이드·아티팩트/스펠을 데이터 중심으로 세분화. 규칙 변경마다 테스트.
4. **이후 — 플레이 점검:** 전투 → 영입 → 파티 편성 → 보상 → 최종 결과까지 자동/수동 검증.

데이터 입력과 엔진 구현을 분리하여, 확인되지 않은 수치를 코드에 직접 박아 넣지 않는 것을 원칙으로 합니다.

## 공통 전투 콘텐츠 데이터 테이블

- `combat-content.json`: 1~6구간별 적 편성(`encounters`)과 독립 몬스터 원본(`monsters`), 전투·시스템 설정(T1~T7), 아티팩트 10종, 스펠 10종, 공컷/치명 피해 계산 계수, 상태이상 분류와 허용 효과 종류의 단일 원본.
- `combat-content.browser.js`: 위 JSON에서 자동 생성하는 브라우저 미러. 직접 수정하지 않는다.
- `game.js`와 `combat-core.js`는 Node에서는 JSON, 브라우저에서는 `CombatContent`를 로드한다.
- `node data/build-browser-data.cjs`는 사도와 전투 콘텐츠 양쪽 브라우저 미러를 생성한다.
- `node data/verify-data.cjs`, `node verify-pve.cjs`로 데이터와 엔진 회귀 검증.

전투 수치는 공개된 공식과 기존 프로토타입 수치를 구분해야 한다. 치명타 확률은 팬 분석 기반 추정치이고, 적 능력치·사도 상세 스킬 수치와 모든 콘텐츠 보정치의 게임 내부 일치를 보장하지 않는다. 이동 및 넉백은 이 프로토타입 범위에서 제외한다.
