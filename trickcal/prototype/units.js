/*
 * 영입 로그라이트 프로토타입 — 사도 데이터
 * 원칙 (프로토타입 0절, 11-26): 실제 사도 이름·성격·역할·배치, 스킬·패시브 효과를 본뜬다.
 * 수치(능력치·계수)는 프로토타입용 값. 그림·리소스는 쓰지 않는다.
 *
 * 지금 들어 있는 15명은 자리 표시용 추상 유닛(placeholder: true)이다.
 * 실제 사도 데이터가 오면 같은 형식으로 바꿔 넣는다. 형식: trickcal/notes/apostle-skills.md
 *
 * ── 사도 한 명의 형식 ──
 * {
 *   id: '고유 id', name: '이름', star: 3, element: '광기|냉정|순수|활발|우울',
 *   role: 'tank|dealer|support',            // 능력치 기본값과 줄(전·중·후열)을 정한다
 *   row: 0|1|2,                              // (선택) 줄을 역할과 다르게 둘 때
 *   stat: { hp: 1, atk: 1, def: 1, spd: 1 }, // (선택) 역할 기본값에 곱하는 배율 (사도끼리의 상대 차이)
 *   low:  { name, effects: [...] },          // 저학년 스킬: SP 100이 되면 발동
 *   high: { name, cd: 초, effects: [...] },  // 고학년 스킬: 월반(학년 조건) 후 열림, 쿨타임마다 발동 [가안]
 *   passive: { name, stats: {...}, onAttack: { chance, effects: [...] }, start: [...] },
 *   source: '출처', checked: false            // 게임에서 확인했는지
 * }
 *
 * ── 효과 블록 (effects 안에 넣는 것) ──
 *   { type: 'dmg',    target: 'one|all|back', mult: 2.0 }            // 공격력 × mult 피해
 *   { type: 'heal',   target: 'one|all|self', pct: 0.3 }             // 대상 최대 체력 × pct 회복 ('one' = 체력 비율이 가장 낮은 아군)
 *   { type: 'shield', target: 'self|one|all', pct: 0.3 }             // 시전자 최대 체력 × pct 보호막
 *   { type: 'shock',  target: 'one|all|back', value: 0.2, dur: 4 }   // 감전: 받는 피해 +value, dur초
 *   { type: 'down',   target: 'one|all|back', dur: 1.5 }             // 쓰러림: dur초 동안 행동 불가
 *   { type: 'thorn',  target: 'self|one|all', value: 0.3, dur: 6 }   // 가시: 받은 피해의 value만큼 되돌림
 *   { type: 'atkUp',  target: 'self|one|all', value: 0.2, dur: 5 }   // 공격 +value
 *   { type: 'atkDown',target: 'one|all|back', value: 0.2, dur: 5 }   // 적 공격 -value
 *   { type: 'spdUp',  target: 'self|one|all', value: 0.2, dur: 5 }   // 공격 속도 +value
 *   { type: 'sp',     target: 'self|one|all', amount: 30 }           // SP 회복
 *   { type: 'cdr',    target: 'self|all', value: 2 }                 // 고학년 스킬 쿨타임 value초 당김
 * 적에게 거는 효과(dmg, shock, down, atkDown)는 적을, 나머지는 아군을 대상으로 한다.
 * 효과 종류가 곧 태그다 (가시·감전·쓰러림·보호막·회복·강화·약화·SP·쿨감). 태그 시너지는 game.js T5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Units = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // 역할별 기본 스킬 (자리 표시용 유닛과 그림자 졸개가 쓴다)
  const ROLE_KITS = {
    tank:    { low: { name: '보호막', effects: [{ type: 'shield', target: 'self', pct: 0.3 }] } },
    dealer:  { low: { name: '필살기', effects: [{ type: 'dmg', target: 'one', mult: 2.6 }] } },
    support: { low: { name: '치유',   effects: [{ type: 'heal', target: 'one', pct: 0.32 }] } },
  };

  // 자리 표시용 추상 유닛 15종 (실제 사도 데이터로 바꿀 것)
  const NAMES = {
    광기: { tank: '바르크', dealer: '카엔', support: '로젤' },
    냉정: { tank: '그레인', dealer: '세린', support: '미르' },
    순수: { tank: '토비', dealer: '핀', support: '라라' },
    활발: { tank: '보보', dealer: '제타', support: '솔' },
    우울: { tank: '모르', dealer: '녹스', support: '엘루' },
  };
  const UNITS = [];
  for (const element of Object.keys(NAMES)) {
    for (const role of ['tank', 'dealer', 'support']) {
      UNITS.push({
        id: `${element}-${role}`, name: NAMES[element][role], star: 3, element, role,
        low: ROLE_KITS[role].low, high: null, passive: null,
        placeholder: true, source: '자리 표시용', checked: false,
      });
    }
  }

  return { UNITS, ROLE_KITS };
});
