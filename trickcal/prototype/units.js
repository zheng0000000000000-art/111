/*
 * 영입 로그라이트 프로토타입 — 사도 데이터
 * 원칙 (프로토타입 0절, 11-26): 실제 사도의 이름·성격·역할·배치, 스킬 효과를 본뜬다.
 * 수치(능력치·계수·쿨타임)는 프로토타입용 값. 그림·리소스는 쓰지 않는다.
 * 자료: trickcal/notes/research/kr-3star-skill-reference.md, 정리: trickcal/notes/apostle-skills.md
 *
 * 옮기는 규칙 (1단계)
 *   - 어사이드(A1~A3)와 애착 아티팩트 조건 효과는 뺀다 → 계정 성장이므로 (제안서 R2)
 *   - 블록이 없는 효과(도발, 넉백, 침묵, 무적, 이동 속도 등)는 빼거나 가까운 블록으로 바꾸고 note에 적는다
 *   - 고학년 쿨타임 = 원작 PvE 대기 × 0.3 (프로토타입 전투가 짧아서)
 *
 * ── 사도 한 명의 형식 ──
 * {
 *   id, name, star: 3, element: '광기|냉정|순수|활발|우울', role: 'tank|dealer|support',
 *   row: 0|1|2,                              // 전열·중열·후열 (원작 배치)
 *   stat: { hp, atk, def, spd },             // (선택) 역할 기본값에 곱하는 배율
 *   low:  { name, effects: [...] },          // 저학년 스킬: SP 100이 되면 발동
 *   high: { name, cd: 초, effects: [...] },  // 고학년 스킬: 월반(3학년~, 가안) 후 쿨타임마다
 *   passive: { name, stats, onAttack: { chance, effects }, start: [...] },
 *   promoteTo: '엘다인 이격 id',            // (호스트일 때) 완주하면 이 사도로 승급
 *   note: '단순화한 점', source: '출처', checked: false (게임에서 확인했는지)
 * }
 *
 * ── 효과 블록 ──
 *   { type: 'dmg',    target, mult }              // 공격력 × mult 피해
 *   { type: 'heal',   target, pct }               // 대상 최대 체력 × pct 회복 (쓰라림이면 줄어듦)
 *   { type: 'shield', target, pct }               // 시전자 최대 체력 × pct 보호막
 *   { type: 'shock',  target, value, dur }        // 감전: 공격 속도 -value (원작은 이동 속도도 감소)
 *   { type: 'bleed',  target, value, heal, dur }  // 쓰라림: 1초마다 시전자 공격력 × value 피해, 받는 회복량 -heal
 *   { type: 'vuln',   target, value, dur }        // 받는 피해 +value
 *   { type: 'down',   target, dur }               // 기절: 행동 불가
 *   { type: 'atkUp' | 'spdUp', target, value, dur }   // 공격 / 공격 속도 +value
 *   { type: 'atkDown', target, value, dur }       // 적 공격(주는 피해) -value
 *   { type: 'sp',     target, amount }            // SP 회복
 *   { type: 'spDown', target, amount }            // 적 SP 감소
 *   { type: 'thorn',  target, value, dur }        // 가시: 받은 피해의 value만큼 되돌림
 *   { type: 'cdr',    target, value }             // 고학년 쿨타임 value초 당김
 *   target — 적에게: 'one'(앞줄) · 'all' · 'back'(가장 뒤) · 'weak'(체력 비율 가장 낮은 적)
 *            아군에게: 'self' · 'one'(체력 비율 가장 낮은 아군) · 'all'
 *   cond: 'shocked' → 감전된 대상에게만
 *   dmg에 perSame: n → 같은 성격 아군 1명당 mult + n
 *   { type: 'barrage', hits, mult, perKill, maxExtra } // 연사: 적 전체에 mult 피해를 hits번, 처치할 때마다 perKill번 더 (에르핀(왕도) 마력 난타)
 * 효과 종류가 곧 태그다. 태그 시너지는 game.js T5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Units = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // 역할별 기본 스킬 (그림자 졸개가 쓴다)
  const ROLE_KITS = {
    tank:    { low: { name: '보호막', effects: [{ type: 'shield', target: 'self', pct: 0.3 }] } },
    dealer:  { low: { name: '필살기', effects: [{ type: 'dmg', target: 'one', mult: 2.6 }] } },
    support: { low: { name: '치유',   effects: [{ type: 'heal', target: 'one', pct: 0.32 }] } },
  };

  const SRC = 'research/kr-3star-skill-reference.md';
  const U = (o) => Object.assign({ star: 3, passive: null, source: SRC, checked: false }, o);

  // 1단계 15명 + 호스트 (apostle-skills.md 1단계 명단)
  const UNITS = [
    // ── 광기 ──
    U({ id: '네티', name: '네티', element: '광기', role: 'tank', row: 0,
      low: { name: '낙석 조심', effects: [{ type: 'shield', target: 'all', pct: 0.2 }] },
      high: { name: '기가 드릴 차지', cd: 9.0, effects: [{ type: 'spdUp', target: 'self', value: 1.0, dur: 6 }] },
      note: '저학년 방어력 증가 뺌. 고학년 집착(공속 +300%)을 공속 증가로' }),
    U({ id: '시스트', name: '시스트', element: '광기', role: 'dealer', row: 1,
      low: { name: '총알 배송', effects: [{ type: 'dmg', target: 'weak', mult: 2.4 }, { type: 'sp', target: 'self', amount: 30 }] },
      high: { name: '플렉스 건', cd: 7.2, effects: [{ type: 'atkUp', target: 'self', value: 0.3, dur: 6 }, { type: 'sp', target: 'self', amount: 50 }] },
      note: '처치 시 SP 회복을 항상 SP 회복으로' }),
    U({ id: '네르', name: '네르', element: '광기', role: 'support', row: 0,
      low: { name: '세계수의 계시', effects: [{ type: 'atkUp', target: 'all', value: 0.2, dur: 6 }] },
      high: { name: '엘드르의 축복', cd: 10.8, effects: [{ type: 'dmg', target: 'all', mult: 1.0 }, { type: 'atkUp', target: 'all', value: 0.15, dur: 6 }] },
      note: '치명 피해 증가를 공격 증가로' }),
    // ── 냉정 ──
    U({ id: '벨벳', name: '벨벳', element: '냉정', role: 'tank', row: 0,
      low: { name: '그냥 다 덤벼!', effects: [{ type: 'dmg', target: 'one', mult: 1.0 }, { type: 'shield', target: 'self', pct: 0.3 }] },
      high: { name: '마법 : 원심 분리', cd: 13.2, effects: [{ type: 'dmg', target: 'all', mult: 1.6 }] },
      note: '도발·넉백 뺌. 받는 물리 피해 감소를 보호막으로' }),
    U({ id: '엘레나', name: '엘레나', element: '냉정', role: 'dealer', row: 1,
      low: { name: '전술 드론 MK-2', effects: [{ type: 'dmg', target: 'all', mult: 1.2 }, { type: 'shock', target: 'all', value: 0.3, dur: 4 }] },
      high: { name: '코드네임 D - CAT', cd: 8.4, effects: [{ type: 'dmg', target: 'all', mult: 2.0 }] },
      note: '' }),
    U({ id: '아멜리아', name: '아멜리아', element: '냉정', role: 'support', row: 2,
      low: { name: '새틀라이트 전술폭격', effects: [{ type: 'dmg', target: 'all', mult: 1.0 }, { type: 'shock', target: 'all', value: 0.3, dur: 4 }] },
      high: { name: '초전도 레이저 캐논', cd: 8.7, effects: [{ type: 'dmg', target: 'all', mult: 2.2 }, { type: 'down', target: 'all', dur: 1.5, cond: 'shocked' }] },
      note: '' }),
    // ── 순수 ──
    U({ id: '셰럼', name: '셰럼', element: '순수', role: 'tank', row: 0,
      low: { name: '위치 아카이브', effects: [{ type: 'mitigate', target: 'all', rate: 0.03, hits: 7, dur: 10 }] },
      high: { name: '생생한 흑역사', cd: 12.0, effects: [{ type: 'dmg', target: 'all', mult: 1.8 }, { type: 'atkDown', target: 'all', value: 0.1, dur: 6 }] },
      note: '저학년 7회 받는 피해 감소 3%를 공통 mitigation 효과로 구현. 받는 회복량 증가·고학년 치명타 감소는 미구현' }),
    U({ id: '다야', name: '다야', element: '순수', role: 'dealer', row: 2,
      low: { name: '다이아 피어스', effects: [{ type: 'dmg', target: 'one', mult: 1.6 }, { type: 'bleed', target: 'all', value: 0.15, heal: 0.3, dur: 5 }] },
      high: { name: '다이아 브레...츄!', cd: 12.0, effects: [{ type: 'dmg', target: 'all', mult: 2.0 }] },
      note: '쓰라림 무작위 2~6명을 전체로. 고학년 기절은 A2라 뺌' }),
    U({ id: '뮤트', name: '뮤트', element: '순수', role: 'support', row: 2,
      low: { name: '웹트래핑', effects: [{ type: 'atkDown', target: 'one', value: 0.25, dur: 5 }] },
      high: { name: '기초적인 해킹', cd: 13.5, effects: [{ type: 'spRegen', target: 'all', pct: 0.10, dur: 10 }, { type: 'vuln', target: 'one', value: 0.32, dur: 10 }] },
      note: '고학년 SP 최대치 10%/초 10초를 공통 지속 회복으로 구현. 원작 고학년 쿨타임 45초를 데모 시간으로 13.5초 축약. 홀로그램 포위·침묵·강화 평타는 미구현' }),
    // ── 활발 ──
    U({ id: '레비(졸업)', name: '레비(졸업)', element: '활발', role: 'tank', row: 0,
      low: { name: '패기 가득한 인재', effects: [{ type: 'dmg', target: 'all', mult: 0.8 }, { type: 'heal', target: 'self', pct: 0.2 }, { type: 'atkDown', target: 'all', value: 0.2, dur: 5 }] },
      high: { name: '열정 넘치는 신입', cd: 9.0, effects: [{ type: 'dmg', target: 'one', mult: 2.5 }, { type: 'spDown', target: 'all', amount: 30 }] },
      note: '디버프 면역·최대 HP 증가 뺌' }),
    U({ id: '루포', name: '루포', element: '활발', role: 'dealer', row: 1,
      low: { name: '루포류 신속베기', effects: [{ type: 'dmg', target: 'back', mult: 1.8 }, { type: 'bleed', target: 'back', value: 0.2, heal: 0.3, dur: 5 }] },
      high: { name: '오의 여우회전!', cd: 10.2, effects: [{ type: 'dmg', target: 'back', mult: 3.0 }, { type: 'shield', target: 'self', pct: 0.15 }] },
      note: '받는 피해 감소를 보호막으로, 넉백 뺌' }),
    U({ id: '두두', name: '두두', element: '활발', role: 'support', row: 0,
      low: { name: '안아두…!', effects: [{ type: 'spDown', target: 'one', amount: 40 }] },
      high: { name: '놀아두!!', cd: 7.5, effects: [{ type: 'shield', target: 'self', pct: 0.3 }, { type: 'down', target: 'back', dur: 1.5 }, { type: 'atkDown', target: 'all', value: 0.15, dur: 5 }] },
      note: '버프 해제·해제 시 SP 회복 뺌. 넉백 뺌' }),
    // ── 우울 ──
    U({ id: '스노키', name: '스노키', element: '우울', role: 'tank', row: 0,
      low: { name: '불법 두유', effects: [{ type: 'shield', target: 'self', pct: 0.3 }, { type: 'vuln', target: 'all', value: 0.15, dur: 5 }] },
      high: { name: '구역 점거', cd: 14.4, effects: [{ type: 'dmg', target: 'all', mult: 1.5 }] },
      note: '전열 보호막을 자신 보호막으로. 받는 물리 피해 증가를 받는 피해 증가로. 넉백 뺌' }),
    U({ id: '림', name: '림', element: '우울', role: 'dealer', row: 0,
      low: { name: '스크래치 사이드', effects: [{ type: 'dmg', target: 'all', mult: 1.2 }, { type: 'heal', target: 'self', pct: 0.1 }, { type: 'bleed', target: 'all', value: 0.12, heal: 0.3, dur: 5 }] },
      high: { name: '그림 하베스트', cd: 16.8, effects: [{ type: 'dmg', target: 'all', mult: 2.0 }, { type: 'heal', target: 'self', pct: 0.15 }] },
      note: '넉백 뺌' }),
    U({ id: '키샤', name: '키샤', element: '우울', role: 'support', row: 1,
      low: { name: '궁극의 멜로디', effects: [{ type: 'atkUp', target: 'all', value: 0.2, dur: 6 }, { type: 'heal', target: 'all', pct: 0.1 }] },
      high: { name: '고! 고! 러브 스테이지!', cd: 7.8, effects: [{ type: 'dmg', target: 'weak', mult: 2.0 }, { type: 'atkDown', target: 'all', value: 0.2, dur: 5 }] },
      note: '팬 서비스 뺌. 공격력 감소(고학년 종료 시)를 바로 적용' }),
    // ── 왕르핀 파티 (11-27, 제안서 R0 · notes/r0-research.md 4-5) ──
    // 성격은 공개 팬 가이드 DB.csv 기준. 비비(신성) · 우로스는 '공명': 영입할 때 성격을 하나 골라 그 성격으로 시너지 · 상성에 들어간다 (11-30 확인)
    // 시작 SP는 원작 시작 SP / 최대 SP 비율로 (passive.start의 sp)
    U({ id: '비비', name: '비비', element: '순수', role: 'tank', row: 0, eldain: true,
      low: { name: '소녀에게 오시려구요?', effects: [{ type: 'shield', target: 'self', pct: 0.45 }, { type: 'vuln', target: 'all', value: 0.15, dur: 8 }] },
      high: { name: '퀵실버랜스', cd: 9.0, effects: [{ type: 'dmg', target: 'back', mult: 3.0 }, { type: 'atkDown', target: 'all', value: 0.125, dur: 7 }] },
      passive: { name: '흡혈 공격', start: [{ type: 'sp', target: 'self', amount: 13 }], onAttack: { chance: 0.3, effects: [{ type: 'heal', target: 'self', pct: 0.15 }] } },
      note: '보호막 파괴 시 범위 피해·방어력 감소를 받는 피해 증가로. 도발 뺌. 강화 공격의 자기 회복을 패시브로. 시작 SP 40/300' }),
    U({ id: '아일라', name: '아일라', element: '순수', role: 'support', row: 1,
      low: { name: '휴가 중 잠적', effects: [{ type: 'shield', target: 'all', pct: 0.3 }, { type: 'atkDown', target: 'all', value: 0.2, dur: 6 }] },
      high: { name: '활활화산', cd: 18.0, effects: [{ type: 'dmg', target: 'all', mult: 1.5 }, { type: 'spdUp', target: 'all', value: 0.3, dur: 8 }] },
      passive: { name: '돌봄', start: [{ type: 'sp', target: 'self', amount: 71 }], onAttack: { chance: 0.3, effects: [{ type: 'heal', target: 'one', pct: 0.1 }] } },
      note: '화산 보호막(아군 전체)을 그대로, 보호막 파괴 시 주는 피해 감소를 공격 감소로. 대분화(공격 속도)만 남기고 화상 · 기절 뺌. 시작 SP 250/350이라 첫 보호막이 빠름' }),
    U({ id: '비비(신성)', name: '비비(신성)', element: '공명', role: 'dealer', row: 1, eldain: true,
      low: { name: '작은 뜻이 빛이 되어', effects: [{ type: 'atkUp', target: 'all', value: 0.3, dur: 8 }, { type: 'dmg', target: 'all', mult: 2.5 }, { type: 'atkDown', target: 'all', value: 0.15, dur: 8 }] },
      high: { name: '모든 이를 굽어살피리', cd: 18.0, effects: [{ type: 'atkUp', target: 'all', value: 0.4, dur: 8 }, { type: 'dmg', target: 'all', mult: 2.0 }, { type: 'vuln', target: 'all', value: 0.15, dur: 8 }] },
      passive: { name: '세 번째 일격', start: [{ type: 'sp', target: 'self', amount: 75 }], onAttack: { chance: 0.33, effects: [{ type: 'dmg', target: 'one', mult: 2.0 }] } },
      note: '주변 아군 공격력 증가를 전체로. 신성 · 가피해 증가를 공격 증가로, 방어력 감소를 받는 피해 증가로. 무적 · 치명 관련 뺌. 공명 성격(영입할 때 성격 선택). 시작 SP 300/400' }),
    U({ id: '우로스', name: '우로스', element: '공명', role: 'support', row: 2, eldain: true,
      stat: { atk: 1.3 },
      low: { name: '순환', effects: [{ type: 'atkUp', target: 'all', value: 0.25, dur: 10 }] },
      high: { name: '압도', cd: 12.0, effects: [{ type: 'dmg', target: 'all', mult: 3.0, perSame: 0.5 }] },
      passive: { name: '소환 공격', start: [{ type: 'sp', target: 'self', amount: 50 }], onAttack: { chance: 0.25, effects: [{ type: 'dmg', target: 'all', mult: 1.2, perSame: 0.2 }] } },
      note: '영역 안 공격력 부여를 아군 전체 공격 증가로. 같은 성격 아군 1명당 추가 피해(고학년 +0.5, 강화 공격 +0.2)는 고른 성격 기준. 무적 뺌. 물리 서포터라 공격 ×1.3. 시작 SP 200/400' }),
    U({ id: '란', name: '란', element: '순수', role: 'dealer', row: 2, eldain: true,
      low: { name: '아랑의 여유', effects: [{ type: 'dmg', target: 'all', mult: 2.0 }, { type: 'bleed', target: 'all', value: 0.3, heal: 0, dur: 10 }, { type: 'atkDown', target: 'all', value: 0.2, dur: 10 }] },
      high: { name: '몰이 사냥', cd: 12.0, effects: [{ type: 'dmg', target: 'weak', mult: 4.0 }] },
      passive: { name: '네 번째 일격', start: [{ type: 'sp', target: 'self', amount: 54 }], onAttack: { chance: 0.25, effects: [{ type: 'dmg', target: 'all', mult: 2.4 }] } },
      note: '늑대 표식(지속 피해 · 피해량 감소)을 쓰라림(회복 감소 없음)과 공격 감소로. 고학년 추가 사용 뺌. 시작 SP 210/390' }),
    U({ id: '스패럿', name: '스패럿', element: '순수', role: 'support', row: 2,
      low: { name: '오늘은 저 녀석이다!', effects: [{ type: 'dmg', target: 'weak', mult: 2.0 }, { type: 'heal', target: 'all', pct: 0.15 }] },
      high: { name: '야아알~! 돌격!', cd: 9.0, effects: [{ type: 'dmg', target: 'all', mult: 2.5 }] },
      passive: { name: '소음', onAttack: { chance: 0.25, effects: [{ type: 'dmg', target: 'one', mult: 3.2 }, { type: 'spDown', target: 'one', amount: 20 }] } },
      note: '낮은 아군 5명 회복을 전체 회복으로, 해적의 낙인 · 넉백 뺌. 강화 공격 소음(SP 감소)을 패시브로' }),
    // ── 호스트 (이번 회차: 에르핀, 완주하면 에르핀(왕도)으로 승급) ──
    U({ id: '에르핀', name: '에르핀', element: '순수', role: 'dealer', row: 2, hostOnly: true, promoteTo: '에르핀(왕도)',
      low: { name: '마력탄 폭주', effects: [{ type: 'dmg', target: 'all', mult: 1.4 }] },
      high: { name: '돌겨어어어!!! 억…?', cd: 13.2, effects: [{ type: 'dmg', target: 'all', mult: 2.2 }] },
      passive: { name: '강화 공격', onAttack: { chance: 0.25, effects: [{ type: 'sp', target: 'self', amount: 50 }] } },
      note: '무작위 적 범위 피해를 전체 피해로. 강화 공격(확률 SP 회복)을 패시브로. 고학년 무적·주는 피해 감소는 A2라 뺌' }),
    U({ id: '에르핀(왕도)', name: '에르핀(왕도)', element: '순수', role: 'dealer', row: 1, eldain: true, hostOnly: true,
      stat: { hp: 1.15, atk: 1.2 },
      low: { name: '마력 난타', effects: [{ type: 'channel', mult: 0.65, interval: 0.2, spCost: 20 / 6, killRefund: 10 / 6, reduction: 0.60, endHeal: 0.20 }] },
      passive: { name: '여왕의 시작', start: [{ type: 'sp', target: 'self', amount: 67 }] },
      high: { name: '에르피엔 펀치', cd: 18, effects: [{ type: 'dmg', target: 'all', mult: 4.0 }, { type: 'atkUp', target: 'self', value: 0.6, dur: 8 }] },
      note: '마력 난타: 최대 600 SP를 정규화하여 발당 20 소모/처치당 10 회복, 시전 중 받는 피해 60% 감소, 종료 시 HP 20% 회복. 타격범위와 피해계수(0.65)는 데모 근사. 고학년 무적 미구현. 능력치 배율은 가안' }),
    // ── 호스트 후보 (다른 회차용, 지금은 쓰지 않음) ──
    U({ id: '티그', name: '티그', element: '활발', role: 'dealer', row: 0, hostOnly: true,
      low: { name: '소닉 블레이드', effects: [{ type: 'dmg', target: 'all', mult: 1.6 }] },
      high: { name: '오버드라이브', cd: 6.0, effects: [{ type: 'atkUp', target: 'self', value: 0.5, dur: 8 }, { type: 'spdUp', target: 'self', value: 0.3, dur: 8 }] },
      note: '오버드라이브 상태를 공격·공속 증가로 (실제 효과 확인 필요). 무적은 A2라 뺌' }),
  ];

  // 트릭컬 노트 어사이드 A1/A2/A3 (24명 전원). A2 고유 동작은 공통 엔진의 지원 범위 내에서 단계적으로 적용.
  const ASIDES = {
  "네르": {
    "a1": {
      "hpPct": 0.06,
      "defPct": 0.06
    },
    "a2": {
      "description": "공격 시 체력 회복, 스킬 사용 중 무적"
    },
    "a3": {
      "scope": "all",
      "damage": 0.15,
      "reduction": 0.075
    }
  },
  "네티": {
    "a1": {
      "hpPct": 0.06,
      "defPct": 0.06
    },
    "a2": {
      "description": "광물 효과 아군 4명 공유, 집착 연장"
    },
    "a3": {
      "scope": "all",
      "reduction": 0.1
    }
  },
  "다야": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "평타 속도 +40%, 평타 피해 +75%, 고학년 쿨 -10초·기절"
    },
    "a3": {
      "scope": "all",
      "damage": 0.225
    }
  },
  "두두": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "웨이브 고학년 즉시 발동, 버프 해제 시 회복"
    },
    "a3": {
      "scope": "row",
      "row": 0,
      "damage": 0.195,
      "reduction": 0.0975
    }
  },
  "란": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "강화 늑대발톱·재사용 대기시간 감소"
    },
    "a3": {
      "scope": "all",
      "damage": 0.15,
      "reduction": 0.075
    }
  },
  "레비(졸업)": {
    "a1": {
      "hpPct": 0.06,
      "defPct": 0.06
    },
    "a2": {
      "description": "치유 강화, 강화 평타 SP 회복"
    },
    "a3": {
      "scope": "all",
      "hpPct": 0.22
    }
  },
  "루포": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "피해량 +60%, SP 회복, 고학년 쿨 -8초"
    },
    "a3": {
      "scope": "all",
      "spdPct": 0.16
    }
  },
  "림": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "공격 속도 +60%"
    },
    "a3": {
      "scope": "all",
      "physicalReduction": 0.17
    }
  },
  "뮤트": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "고학년 이후 홀로그램 대상 스킬 피해량 버프 및 방어력 감소"
    },
    "a3": {
      "scope": "all",
      "damage": 0.225
    }
  },
  "벨벳": {
    "a1": {
      "hpPct": 0.06,
      "defPct": 0.06
    },
    "a2": {
      "description": "직접 피해 대응 보호막, 고학년 쿨 감소"
    },
    "a3": {
      "scope": "all",
      "physicalReduction": 0.17
    }
  },
  "비비": {
    "a1": {
      "hpPct": 0.06,
      "defPct": 0.06
    },
    "a2": {
      "description": "받는 스킬 피해 -33%, 기본공격 SP 감소, 대상 보호막"
    },
    "a3": {
      "scope": "all",
      "reduction": 0.1,
      "spdPct": 0.07
    }
  },
  "비비(신성)": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "신성 보유 시 전체 비비의 은총"
    },
    "a3": {
      "scope": "all",
      "damage": 0.225,
      "reduction": 0.06
    }
  },
  "셰럼": {
    "a1": {
      "hpPct": 0.06,
      "defPct": 0.06
    },
    "a2": {
      "description": "무적·기절·고학년 쿨 감소·적 피해량 감소"
    },
    "a3": {
      "scope": "all",
      "reduction": 0.1
    }
  },
  "스노키": {
    "a1": {
      "hpPct": 0.06,
      "defPct": 0.06
    },
    "a2": {
      "description": "시작 보호막·아군 체력 추가·피해 감소"
    },
    "a3": {
      "scope": "all",
      "reduction": 0.1
    }
  },
  "스패럿": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "SP 100% 회복, 스킬 피해 증감"
    },
    "a3": {
      "scope": "all",
      "crit": 0.075,
      "critDamage": 0.075
    }
  },
  "시스트": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "저학년 스킬 +25%, 고학년 +15%, SP 회복"
    },
    "a3": {
      "scope": "all",
      "skill": 0.33
    }
  },
  "아멜리아": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "공격 속도·강화 평타 확률 상승"
    },
    "a3": {
      "scope": "row",
      "row": 2,
      "spRegen": 4
    }
  },
  "아일라": {
    "a1": {
      "hpPct": 0.06,
      "defPct": 0.06
    },
    "a2": {
      "description": "화상·공격속도 저하"
    },
    "a3": {
      "scope": "all",
      "hpPct": 0.22
    }
  },
  "에르핀": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "HP 15%·SP 75% 회복·피해량 감소"
    },
    "a3": {
      "scope": "row",
      "row": 2,
      "damage": 0.195,
      "reduction": 0.0975
    }
  },
  "에르핀(왕도)": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "순수 카운트 +1, 난타 중 행동방해 면역",
      "immunityDuringChannel": ["down","taunt","silence","curiosity","surprise"]
    },
    "a3": {
      "scope": "all",
      "damage": 0.225,
      "reduction": 0.06
    }
  },
  "엘레나": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "공격속도 +25%, 저학년 +33%, 고학년 +50%, SP 감소"
    },
    "a3": {
      "scope": "all",
      "spdPct": 0.07,
      "reduction": 0.075
    }
  },
  "우로스": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "동일 성격 2명 취급 추가 비수·받는 피해 증가"
    },
    "a3": {
      "scope": "same",
      "damage": 0.45,
      "reduction": 0.12
    }
  },
  "키샤": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "최대 HP +15%·아군 체력 회복"
    },
    "a3": {
      "scope": "row",
      "row": 1,
      "damage": 0.195,
      "reduction": 0.0975
    }
  },
  "티그": {
    "a1": {
      "hpPct": 0.06,
      "atkPct": 0.06
    },
    "a2": {
      "description": "피해량 +25%·공속 +20%·무적"
    },
    "a3": {
      "scope": "all",
      "reduction": 0.1
    }
  }
};
  const MAX_SKILLS = {
  "네르": {
    "low": "64% 피해량 증가 7초",
    "high": "1220% 마법 피해, 치명 피해 +55% 12초",
    "highCooldownSeconds": 36
  },
  "네티": {
    "low": "최대 HP 105% 보호막, 방어력 +46%",
    "high": "공격 속도 +330%, 집착 15초",
    "highCooldownSeconds": 30
  },
  "다야": {
    "low": "마법 피해 556%, 쓰라림 8초",
    "high": "마법 피해 760%",
    "highCooldownSeconds": 40
  },
  "두두": {
    "low": "물리 피해 908%, SP -50",
    "high": "물리 피해 1800%, 야광 보호막 100%",
    "highCooldownSeconds": 25
  },
  "란": {
    "low": "늑대 표식 604%, 표식 피해 476%",
    "high": "늑대 발톱 250%, 강화 400%",
    "highCooldownSeconds": 0
  },
  "레비(졸업)": {
    "low": "HP 회복 56%, 총 물리 피해 1335%",
    "high": "초당 물리 피해 274%",
    "highCooldownSeconds": 30
  },
  "루포": {
    "low": "타격당 물리 피해 248%",
    "high": "총 물리 피해 2088%",
    "highCooldownSeconds": 34
  },
  "림": {
    "low": "HP 회복 22%, 물리 피해 780%",
    "high": "총 물리 피해 842%",
    "highCooldownSeconds": 56
  },
  "뮤트": {
    "low": "지속 마법 피해 122%/중첩",
    "high": "받는 스킬 피해 +56%, 최대 SP 10%/초 회복",
    "highCooldownSeconds": 45
  },
  "벨벳": {
    "low": "받는 물리 피해 -31%·추가 -13%",
    "high": "물리 피해 2152% + 마지막 538%",
    "highCooldownSeconds": 44
  },
  "비비": {
    "low": "보호막 6초, 파괴 마법 피해 459%",
    "high": "마법 피해 2400%",
    "highCooldownSeconds": 30
  },
  "비비(신성)": {
    "low": "공격력 +66%, 총 마법 피해 2800%",
    "high": "신성 확장 스킬",
    "highCooldownSeconds": 60
  },
  "셰럼": {
    "low": "7회 피격 감소 5%, 받는 회복량 +23%",
    "high": "초당 마법 피해 250%",
    "highCooldownSeconds": 40
  },
  "스노키": {
    "low": "지속 HP 회복 공격력 533%, 보호막",
    "high": "물리 피해 760%, 강화 1011%",
    "highCooldownSeconds": 48
  },
  "스패럿": {
    "low": "낙인 및 물리 피해",
    "high": "총 물리 피해 1630%",
    "highCooldownSeconds": 0
  },
  "시스트": {
    "low": "물리 피해 1000~2820%",
    "high": "피해량 +39%, SP 회복 71%",
    "highCooldownSeconds": 24
  },
  "아멜리아": {
    "low": "물리 피해 640%, 감전 6초",
    "high": "물리 피해 275% + 최종 1100%",
    "highCooldownSeconds": 29
  },
  "아일라": {
    "low": "보호막 8초, 화산 정령 피해 216%",
    "high": "화산 정령 추가 효과",
    "highCooldownSeconds": 60
  },
  "에르핀": {
    "low": "총 마법 피해 780%",
    "high": "마법 피해 1130%",
    "highCooldownSeconds": 44
  },
  "에르핀(왕도)": {
    "low": "타수당 마법 피해 880%, SP 20 소모, 처치 시 SP 10 회복",
    "high": "마법 피해 3850% + 최종 1185%, 스킬 피해 +67.5%",
    "highCooldownSeconds": 60
  },
  "엘레나": {
    "low": "물리 피해 675%, 감전",
    "high": "물리 피해 569% + 마지막 폭파 569%",
    "highCooldownSeconds": 28
  },
  "우로스": {
    "low": "피해량 +62%",
    "high": "지배 영역 강화",
    "highCooldownSeconds": 40
  },
  "키샤": {
    "low": "피해량 +36%, HP 회복 46%",
    "high": "마법 피해 4920% + 폭발 2010%",
    "highCooldownSeconds": 26
  },
  "티그": {
    "low": "물리 피해 765%",
    "high": "오버드라이브",
    "highCooldownSeconds": 20
  }
};
  for (const unit of UNITS) {
    unit.skillLevel = 13;
    unit.officialMax = MAX_SKILLS[unit.id];
    if (unit.high && unit.officialMax.highCooldownSeconds) unit.high.cd=unit.officialMax.highCooldownSeconds;
    unit.aside = ASIDES[unit.id];
    unit.asideEquipped = true;
  }

  const MAGIC_ATTACK_IDS = ["네르","다야","뮤트","비비","비비(신성)","셰럼","아일라","에르핀","에르핀(왕도)","키샤","란"];
  for (const unit of UNITS) unit.attackType = MAGIC_ATTACK_IDS.includes(unit.id) ? 'magic' : 'physical';
  // 학년별 규칙은 현재의 6학년 고정 체험 설정과 독립적으로 보관한다.
  // 아직 확인되지 않은 성장 능력치 계수는 null로 두며 임의 보간하지 않는다.
  const GRADE_TABLE = Object.freeze(Array.from({length:6}, (_,i) => Object.freeze({
    grade:i+1, lowUnlocked:true, highUnlocked:i+1>=4, growthMultiplier:null,
  })));
  const GRADE_EXCEPTIONS = Object.freeze({
    '다야': {
      1:{lowTargetCount:2,source:'트릭컬 노트 Lv.13 스킬 설명'},
      2:{lowTargetCount:3,source:'트릭컬 노트 Lv.13 스킬 설명'},
      4:{lowTargetCount:4,killExtraAttacks:1,source:'트릭컬 노트 Lv.13 스킬 설명'},
      6:{lowTargetCount:6,killExtraAttacks:2,source:'트릭컬 노트 Lv.13 스킬 설명'},
    },
  });
  for (const unit of UNITS) {
    const overrides = GRADE_EXCEPTIONS[unit.id] || {};
    unit.grades = GRADE_TABLE.map(g => Object.assign({},g,overrides[g.grade]||{}));
  }
  return { UNITS, ROLE_KITS, ASIDES, MAX_SKILLS, GRADE_TABLE, GRADE_EXCEPTIONS };
});
