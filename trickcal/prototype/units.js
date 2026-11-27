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
      low: { name: '위치 아카이브', effects: [{ type: 'shield', target: 'all', pct: 0.15 }] },
      high: { name: '생생한 흑역사', cd: 12.0, effects: [{ type: 'dmg', target: 'all', mult: 1.8 }, { type: 'atkDown', target: 'all', value: 0.1, dur: 6 }] },
      note: '받는 피해 감소(주변)를 보호막으로, 받는 회복량 증가 뺌. 치명타 감소를 공격 감소로. 기절은 A2라 뺌' }),
    U({ id: '다야', name: '다야', element: '순수', role: 'dealer', row: 2,
      low: { name: '다이아 피어스', effects: [{ type: 'dmg', target: 'one', mult: 1.6 }, { type: 'bleed', target: 'all', value: 0.15, heal: 0.3, dur: 5 }] },
      high: { name: '다이아 브레...츄!', cd: 12.0, effects: [{ type: 'dmg', target: 'all', mult: 2.0 }] },
      note: '쓰라림 무작위 2~6명을 전체로. 고학년 기절은 A2라 뺌' }),
    U({ id: '뮤트', name: '뮤트', element: '순수', role: 'support', row: 2,
      low: { name: '웹트래핑', effects: [{ type: 'atkDown', target: 'one', value: 0.25, dur: 5 }] },
      high: { name: '기초적인 해킹', cd: 13.5, effects: [{ type: 'sp', target: 'all', amount: 30 }, { type: 'vuln', target: 'one', value: 0.25, dur: 6 }] },
      note: '홀로그램 포위를 공격 감소로. 침묵 뺌. 받는 스킬 피해 증가를 받는 피해 증가로' }),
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
    // ── 호스트 (이번 회차: 에르핀, 완주하면 에르핀(왕도)으로 승급) ──
    U({ id: '에르핀', name: '에르핀', element: '순수', role: 'dealer', row: 2, hostOnly: true, promoteTo: '에르핀(왕도)',
      low: { name: '마력탄 폭주', effects: [{ type: 'dmg', target: 'all', mult: 1.4 }] },
      high: { name: '돌겨어어어!!! 억…?', cd: 13.2, effects: [{ type: 'dmg', target: 'all', mult: 2.2 }] },
      passive: { name: '강화 공격', onAttack: { chance: 0.25, effects: [{ type: 'sp', target: 'self', amount: 50 }] } },
      note: '무작위 적 범위 피해를 전체 피해로. 강화 공격(확률 SP 회복)을 패시브로. 고학년 무적·주는 피해 감소는 A2라 뺌' }),
    U({ id: '에르핀(왕도)', name: '에르핀(왕도)', element: '순수', role: 'dealer', row: 1, eldain: true, hostOnly: true,
      stat: { hp: 1.15, atk: 1.2 },
      low: { name: '마력 난타', effects: [{ type: 'dmg', target: 'all', mult: 2.5 }, { type: 'shield', target: 'self', pct: 0.2 }, { type: 'heal', target: 'self', pct: 0.2 }] },
      high: { name: '에르피엔 펀치', cd: 18, effects: [{ type: 'dmg', target: 'all', mult: 4.0 }, { type: 'atkUp', target: 'self', value: 0.6, dur: 8 }] },
      note: '연속 공격을 전체 피해 한 번으로. 시전 중 받는 피해 감소를 보호막으로. 스킬 피해 증가를 공격 증가로. 무적 뺌. 엘다인이라 능력치 ×1.15/×1.2 (가안)' }),
    // ── 호스트 후보 (다른 회차용, 지금은 쓰지 않음) ──
    U({ id: '티그', name: '티그', element: '활발', role: 'dealer', row: 0, hostOnly: true,
      low: { name: '소닉 블레이드', effects: [{ type: 'dmg', target: 'all', mult: 1.6 }] },
      high: { name: '오버드라이브', cd: 6.0, effects: [{ type: 'atkUp', target: 'self', value: 0.5, dur: 8 }, { type: 'spdUp', target: 'self', value: 0.3, dur: 8 }] },
      note: '오버드라이브 상태를 공격·공속 증가로 (실제 효과 확인 필요). 무적은 A2라 뺌' }),
  ];

  // 메이저 조합 체험 전용. 원작 스킬명·역할·배치를 바탕으로 데모용 효과·수치를 사용한다.
  const dm=(target,mult)=>({type:'dmg',target,mult});
  const pulse=(target,mult,dur)=>({type:'pulse',target,mult,dur});
  const fx=(type,target,value,dur)=>({type,target,value,dur});
  const heal=(target,pct)=>({type:'heal',target,pct});
  const shield=(target,pct)=>({type:'shield',target,pct});
  const sp=(target,amount)=>({type:'sp',target,amount});
  const stop=(target,dur)=>({type:'down',target,dur});
  const kit=(id,element,role,row,eldain,demoSp,low,high,note,passive=null)=>U({
    id,name:id,element,role,row,eldain,demoSp,metaOnly:true,passive,note,
    low:{name:low[0],effects:low.slice(1)}, high:{name:high[0],cd:high[1],effects:high.slice(2)},
  });
  UNITS.push(
    kit('비비','순수','tank',0,true,15,['소녀에게 오시려구요?',shield('self',.28)],['퀵실버랜스',9,dm('back',1.8),fx('atkDown','all',.12,5)],'도발·보호막 파괴 연동과 어사이드 제외'),
    kit('아일라','순수','support',1,false,65,['휴가 중 잠적',shield('all',.15)],['활활화산',9,dm('all',.6),stop('one',1),pulse('all',.24,3)],'화산 보호막은 일반 보호막, 정령 소환과 대분화 세부 효과 제외'),
    kit('비비(신성)','공명','dealer',1,true,55,['작은 뜻이 빛이 되어',dm('all',.75),fx('atkUp','all',.22,6),fx('atkDown','all',.12,5)],['모든 이를 굽어살피리',12,dm('all',1.25),fx('skillUp','all',.20,6)],'주변을 전체로, 신성·치명 전환·무적 제외'),
    kit('우로스','공명','support',2,true,40,['순환',fx('atkUp','all',.25,7)],['압도',12,dm('all',1.6)],'영역/공격력 참조를 고정 비율 공격 강화로, 무적 제외'),
    kit('란','순수','dealer',2,true,40,['아랑의 여유',dm('all',.75),pulse('all',.20,5)],['몰이 사냥',12,dm('weak',2.5)],'늑대 표식은 지속 피해, 고학년 연타는 합산'),
    kit('스패럿','순수','support',2,false,0,['오늘은 저 녀석이다!',dm('tough',1.2),heal('all',.10),fx('vuln','tough',.14,5)],['야아알~! 돌격!',9,dm('all',1.6)],'낙인은 취약으로, 장시간 돌격과 보호막 파괴는 합산 피해로'),
    kit('네르(빡침)','활발','dealer',2,true,60,['성전 선포',dm('all',.55),fx('basicUp','all',.18,8)],['교단의 심판',12,dm('all',1.35),fx('extraBasic','self',.45,9)],'빡침 동안 평타에 추가타. 깃발 개체와 어사이드 효과 제외'),
    kit('벨라','활발','tank',0,true,30,['경계선상의 유령',dm('all',.5),fx('atkUp','all',.17,7),shield('self',.18)],['앳된 존재의 증명',8,dm('all',.65),heal('all',.12)],'존속·영속은 단순 강화 및 보호막, 별도 부활·도발 제외'),
    kit('우이','활발','support',1,true,40,['개굴비',dm('all',.38),heal('all',.09),sp('all',14)],['말하는대로!',10,heal('one',.25),shield('one',.16),sp('lowsp',30)],'장판의 지역·주기 효과를 즉시 적용'),
    kit('모모','활발','dealer',2,false,38,['두배로 안아준닷',shield('front',.28),fx('shock','one',.25,3)],['초살 람쥐썬더',12,dm('back',1.9),shield('front',.25)],'분신 개체 대신 전열 피해를 먼저 받는 보호막으로 단순화'),
    kit('슈로','활발','support',0,false,50,['조율',shield('all',.09),fx('basicUp','dealers',.24,6)],['종이 한장 차이',6,dm('all',1.15)],'영역을 전체로, 딜러 평타 강화만 유지. 공격 복사 제외'),
    kit('요미','우울','dealer',1,true,52,['달바라기',pulse('all',.31,6),fx('atkDown','all',.18,5)],['지극정성의 마중',12,dm('all',.7),sp('all',15),{type:'spDown',target:'all',amount:15}],'장판은 적마다 남는 지속 피해로. 소환 및 이동 제외'),
    kit('아사나','우울','tank',0,false,65,['마력 분출',dm('one',.75),shield('self',.24)],['명상 시간',12,dm('all',.9),heal('all',.17),{type:'spDown',target:'all',amount:15}],'주변 회복을 전체로, 세 번째 사용 기절·시간 증가 제외'),
    kit('포셔','우울','support',2,false,0,['무슨 포션 줄까?',heal('one',.20)],['감자 고구마!',5,stop('two',1.8)],'회복 포션 고정, 고구마 변이는 두 적 행동 중단으로'),
    kit('아멜리아(R41)','우울','support',2,false,50,['엘렌-A 오버차지',heal('all',.11),shield('all',.06)],['초고출력 전자포',12,dm('all',1),{...stop('all',1.6),cond:'shocked'}],'오버힐을 약한 보호막으로, 감전 대상 기절 유지',{name:'기본 레이저',onAttack:{chance:.5,effects:[fx('shock','one',.25,5)]}}),
    kit('우이(기억)','냉정','support',2,true,55,['행복 전파자',heal('self',.22),shield('all',.10)],['이젠 피하지 않아',7,pulse('all',.42,4)],'클로버를 보호막으로, 연못 피해는 시전할 때마다 3단계까지 강화'),
    kit('이드','냉정','tank',0,true,52,['흐릿한 경계',shield('self',.33)],['너와 나의 우주',13,dm('all',.7),fx('skillUp','all',.22,6),{type:'spDown',target:'all',amount:15}],'전투불능 시 보호와 어사이드 제외, 주변을 전체로'),
    kit('디아나(왕년)','냉정','dealer',0,true,24,['찢는다',dm('all',.85),{type:'spDown',target:'all',amount:14}],['부순다',12,dm('all',1.6),shield('self',.20)],'물리 취약 및 백수공권 세부 효과 제외'),
    kit('아라그니아','냉정','support',1,false,60,['마음속의 펄',heal('one',.29)],['파도 치는 피날레',8,dm('one',1.25),fx('atkDown','all',.20,6)],'진주 구슬의 피격 연동 회복을 즉시 적용'),
    kit('스키아','광기','dealer',2,false,40,['오래된 맹세',pulse('all',.34,5)],['고대 사제의 기도',10,dm('back',2.3),stop('back',1.4)],'소환 대신 지속 피해, 반복 시 침묵 제외'),
    kit('티그(영웅)','광기','dealer',2,true,0,['사슴류 베기',dm('all',1.1),fx('cdr','self',2)],['맹호류 결착',10,dm('all',1.9)],'전·중·후열 중 후열로 고정, 위치 이동·무적은 제외'),
    kit('실비아','광기','tank',0,true,30,['궁극의 유희',fx('spdUp','all',.18,5),fx('cdr','all',1.5),heal('self',.14)],['소녀에게 오시려고요?',15,dm('all',.65),shield('all',.13)],'초청객의 공속·고학년 지원만 유지. A2 SP 회복 제외'),
    kit('리뉴아','광기','dealer',1,true,35,['시공의 메아리',dm('all',.85)],['타임 브레이크',11,dm('all',1.0),fx('spdUp','all',.23,5),fx('shock','all',.25,4),fx('cdr','all',1.5)],'시간 가속을 공속·대기 단축으로, 물리 전용 공격 증가 등 제외'),
    kit('폴랑','광기','support',2,false,0,['요정 왕국에 경례',heal('all',.14),fx('skillUp','all',.21,6)],['로얄 스트레이트',6,dm('all',.6),heal('all',.09)],'후열 무적 등을 제외하고 회복·스킬 피해 증가 유지'),
    kit('롤렛','광기','dealer',2,false,25,['갈채를 먹는 엔터테이너',dm('back',1.55),fx('cdr','highest',1.5)],['관객을 사로잡는 트릭스터',11,dm('back',1.7),stop('back',1.6)],'최원거리 범위를 후열 한 명으로, 무작위 아군 대신 공격력 1위 지원')
  );

  return { UNITS, ROLE_KITS };
});
