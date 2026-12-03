'use strict';
/* ───────── 데이터: 기질 · 성장 · 단원 · 적 · 이벤트 ─────────
   단원 한 명 = 객체 하나. 스킬은 공통 효과(fx) 조합으로만 적는다. */

const TEMPERS = {
  sun:   { name: '순수', color: '#3fd49a' },
  frost: { name: '냉정', color: '#5cc8ff' },
  ember: { name: '광기', color: '#ff6a4d' },
  gale:  { name: '활발', color: '#ffb52e' },
  shade: { name: '우울', color: '#a184ff' },
  prism: { name: '공명', color: '#ff8ad1' },
};
const TEMPER_KEYS = ['sun', 'frost', 'ember', 'gale', 'shade'];
// 광기 → 순수 → 냉정 → 광기, 활발 ↔ 우울
const BEATS = { ember: 'sun', sun: 'frost', frost: 'ember', gale: 'shade', shade: 'gale' };
const AFF_GOOD = 1.5, AFF_BAD = 0.75;

const STAGES = [
  { name: '3성 · 기본',     short: '★3',   stat: 1,   skill: 0,   cost: 12, note: '갓 합류한 모습' },
  { name: '스킬 레벨 상승',   short: '숙지', stat: 1,   skill: 0.4, cost: 20, note: '스킬 피해 +40%' },
  { name: '5성',     short: '★5',   stat: 1.3, skill: 0.4, cost: 32, note: '체력·공격력 ×1.3' },
  { name: '어사이드 2단계', short: '각성', stat: 1.3, skill: 1.0, cost: null, note: '스킬 피해 +100% · 각성 효과 해금' },
];
const SYNERGY = [[6, 1], [4, 0.55], [2, 0.2]];
const ROLE = { dealer: '딜러', tank: '탱커', support: '서포터' };
const ROWN = { front: '전열', mid: '중열', back: '후열' };

const CHARS = {
  "iris": {
    "id": "iris",
    "name": "아이리스",
    "title": "순수 · 딜러",
    "temper": "sun",
    "role": "dealer",
    "row": "back",
    "hp": 93,
    "atk": 12.63,
    "defP": 3.6325,
    "defM": 3.6325,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 0,
    "spr": 20,
    "ultCd": 35,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%95%84%EC%9D%B4%EB%A6%AC%EC%8A%A4.webp",
    "lead": true,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 0
    },
    "bio": "Lv.10 수치 기준 근사. 강화 공격(4타마다)은 25% 확률 발동으로, 정령 꼬임 추가 피해·감전은 대상이 받는 피해 증가 10초로, 고학년의 녹지화 지대(주기 피해)와 꽃은 전체 피해 두 번으로 옮겼다. 공격력 1위 대상 지정과 뿌듯함(강화 저학년)은 미구현.",
    "join": "아이리스 합류!",
    "passive": {
      "name": "강화 공격",
      "on": "atk",
      "chance": 0.25,
      "fx": [
        {
          "k": "dmg",
          "to": "e1",
          "m": 1
        },
        {
          "k": "debuff",
          "to": "e1",
          "s": "vuln",
          "v": 0.1,
          "d": 3
        }
      ]
    },
    "adlib": {
      "name": "브언개 프억포웅",
      "fx": [
        {
          "k": "dmg",
          "to": "e1",
          "m": 15.75
        },
        {
          "k": "debuff",
          "to": "e1",
          "s": "vuln",
          "v": 0.3,
          "d": 10
        }
      ]
    },
    "ult": {
      "name": "자르아나라 나므나므",
      "fx": [
        {
          "k": "buff",
          "to": "self",
          "s": "sprPct",
          "v": 0.075,
          "d": 10
        },
        {
          "k": "dmg",
          "to": "eAll",
          "m": 12.5
        },
        {
          "k": "dmg",
          "to": "eAll",
          "m": 10.5
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 1명 피해 1575% / 적 1명 받는 피해 +30% 10초",
      "자신 SP 초당 7.5% 회복 10초 / 적 전체 피해 1250% / 적 전체 피해 1050%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 1명 피해 1575% / 적 1명 받는 피해 +30% 10초",
      "자신 SP 초당 7.5% 회복 10초 / 적 전체 피해 1250% / 적 전체 피해 1050%"
    ],
    "notes": [
      {
        "id": "a",
        "text": "받는 피해 증가 대상에게 고학년 스킬 사용",
        "story": "스킬 연계 확인"
      },
      {
        "id": "b",
        "text": "한 전투에서 저학년 4회 사용",
        "story": "SP 공급 효과 확인"
      },
      {
        "id": "c",
        "text": "어사이드 2단계에서 고학년 사용",
        "story": "성장 효과 확인"
      }
    ],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "자르아나라 나므나므",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": [
      {
        "name": "SP 공급 조합",
        "ids": [
          "apostle9",
          "apostle41",
          "apostle58",
          "apostle16",
          "apostle19"
        ],
        "why": "스킬을 더 자주 사용"
      },
      {
        "name": "공격 속도 조합",
        "ids": [
          "apostle56",
          "apostle32",
          "apostle54",
          "apostle16",
          "apostle19"
        ],
        "why": "기본 공격을 더 자주 사용"
      }
    ]
  },
  "apostle1": {
    "id": "apostle1",
    "name": "네티",
    "title": "광기 · 탱커",
    "temper": "ember",
    "role": "tank",
    "row": "front",
    "hp": 138,
    "atk": 10.535,
    "defP": 4.230833333333333,
    "defM": 4.230833333333333,
    "attackType": "물리",
    "spMax": 300,
    "sp0": 150,
    "spr": 25,
    "ultCd": 30,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%84%A4%ED%8B%B0.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 1
    },
    "bio": "저학년 방어력 증가 뺌. 고학년 집착(공속 +300%)을 공속 증가로",
    "join": "네티 합류!",
    "passive": null,
    "adlib": {
      "name": "낙석 조심",
      "fx": [
        {
          "k": "shield",
          "to": "aAll",
          "p": 0.2,
          "d": 6
        }
      ]
    },
    "ult": {
      "name": "기가 드릴 차지",
      "fx": [
        {
          "k": "buff",
          "to": "self",
          "s": "aspd",
          "v": 1,
          "d": 6
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 보호막 시전자 최대 체력의 20%",
      "자신 공격 속도 +100% 6초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 보호막 시전자 최대 체력의 20%",
      "자신 공격 속도 +100% 6초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "기가 드릴 차지",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle2": {
    "id": "apostle2",
    "name": "시스트",
    "title": "광기 · 딜러",
    "temper": "ember",
    "role": "dealer",
    "row": "mid",
    "hp": 43,
    "atk": 8.765,
    "defP": 2.1333333333333333,
    "defM": 2.13,
    "attackType": "물리",
    "spMax": 300,
    "sp0": 0,
    "spr": 25,
    "ultCd": 24,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%8B%9C%EC%8A%A4%ED%8A%B8.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 2
    },
    "bio": "처치 시 SP 회복을 항상 SP 회복으로",
    "join": "시스트 합류!",
    "passive": null,
    "adlib": {
      "name": "총알 배송",
      "fx": [
        {
          "k": "dmg",
          "to": "eLow",
          "m": 2.4
        },
        {
          "k": "sp",
          "to": "self",
          "v": 30
        }
      ]
    },
    "ult": {
      "name": "플렉스 건",
      "fx": [
        {
          "k": "buff",
          "to": "self",
          "s": "out",
          "v": 0.33,
          "d": 10
        },
        {
          "k": "sp",
          "to": "self",
          "v": 62
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "체력 낮은 적 1명 피해 240% / 자신 SP +30",
      "자신 주는 피해 +33% 10초 / 자신 SP +62"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "체력 낮은 적 1명 피해 240% / 자신 SP +30",
      "자신 주는 피해 +33% 10초 / 자신 SP +62"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "플렉스 건",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle3": {
    "id": "apostle3",
    "name": "네르",
    "title": "광기 · 서포터",
    "temper": "ember",
    "role": "support",
    "row": "front",
    "hp": 84,
    "atk": 8.805,
    "defP": 2.7908333333333335,
    "defM": 2.7975,
    "attackType": "마법",
    "spMax": 510,
    "sp0": 255,
    "spr": 34,
    "ultCd": 36,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%84%A4%EB%A5%B4.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 3
    },
    "bio": "치명 피해 증가를 공격 증가로",
    "join": "네르 합류!",
    "passive": null,
    "adlib": {
      "name": "세계수의 계시",
      "fx": [
        {
          "k": "buff",
          "to": "aAll",
          "s": "out",
          "v": 0.51,
          "d": 7
        }
      ]
    },
    "ult": {
      "name": "엘드르의 축복",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 9.8
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "critDmg",
          "v": 0.47,
          "d": 12
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 주는 피해 +51% 7초",
      "적 전체 피해 980% / 아군 전체 치명 피해 +47% 12초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 주는 피해 +51% 7초",
      "적 전체 피해 980% / 아군 전체 치명 피해 +47% 12초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "엘드르의 축복",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle4": {
    "id": "apostle4",
    "name": "벨벳",
    "title": "냉정 · 탱커",
    "temper": "frost",
    "role": "tank",
    "row": "front",
    "hp": 153,
    "atk": 7.22,
    "defP": 3.7258333333333336,
    "defM": 3.3233333333333333,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 0,
    "spr": 26,
    "ultCd": 44,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%B2%A8%EB%B2%B3.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 4
    },
    "bio": "도발·넉백 뺌. 받는 물리 피해 감소를 보호막으로",
    "join": "벨벳 합류!",
    "passive": null,
    "adlib": {
      "name": "그냥 다 덤벼!",
      "fx": [
        {
          "k": "dmg",
          "to": "e1",
          "m": 1
        },
        {
          "k": "shield",
          "to": "self",
          "p": 0.3,
          "d": 6
        }
      ]
    },
    "ult": {
      "name": "마법 : 원심 분리",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 1.6
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 1명 피해 100% / 자신 보호막 시전자 최대 체력의 30%",
      "적 전체 피해 160%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 1명 피해 100% / 자신 보호막 시전자 최대 체력의 30%",
      "적 전체 피해 160%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "마법 : 원심 분리",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle5": {
    "id": "apostle5",
    "name": "엘레나",
    "title": "냉정 · 딜러",
    "temper": "frost",
    "role": "dealer",
    "row": "mid",
    "hp": 80,
    "atk": 12.735,
    "defP": 3.06,
    "defM": 2.1308333333333334,
    "attackType": "물리",
    "spMax": 350,
    "sp0": 0,
    "spr": 25,
    "ultCd": 28,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%97%98%EB%A0%88%EB%82%98.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 5
    },
    "bio": "저학년 감전 및 고학년 범위 피해를 공통 효과로 근사. 원작 피해 계수와 데모 계수 차이 유지.",
    "join": "엘레나 합류!",
    "passive": null,
    "adlib": {
      "name": "전술 드론 MK-2",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 1.2
        },
        {
          "k": "bleed",
          "to": "eAll",
          "m": 0.3,
          "d": 4
        }
      ]
    },
    "ult": {
      "name": "코드네임 D - CAT",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 2
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 120% / 적 전체 감전 30% 4초",
      "적 전체 피해 200%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 120% / 적 전체 감전 30% 4초",
      "적 전체 피해 200%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "코드네임 D - CAT",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle6": {
    "id": "apostle6",
    "name": "아멜리아",
    "title": "냉정 · 서포터",
    "temper": "frost",
    "role": "support",
    "row": "back",
    "hp": 61,
    "atk": 7.97,
    "defP": 2.6633333333333336,
    "defM": 2.7933333333333334,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 0,
    "spr": 27,
    "ultCd": 29,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%95%84%EB%A9%9C%EB%A6%AC%EC%95%84.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 6
    },
    "bio": "저학년 감전과 고학년 조건부 기절을 공통 효과로 근사. 기절 조건과 피해 계수는 데모 가안.",
    "join": "아멜리아 합류!",
    "passive": null,
    "adlib": {
      "name": "새틀라이트 전술폭격",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 1
        },
        {
          "k": "bleed",
          "to": "eAll",
          "m": 0.3,
          "d": 4
        }
      ]
    },
    "ult": {
      "name": "초전도 레이저 캐논",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 2.2
        },
        {
          "k": "stun",
          "to": "eAll",
          "d": 1.5
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 100% / 적 전체 감전 30% 4초",
      "적 전체 피해 220% / 적 전체 기절 1.5초 (조건부)"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 100% / 적 전체 감전 30% 4초",
      "적 전체 피해 220% / 적 전체 기절 1.5초 (조건부)"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "초전도 레이저 캐논",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle7": {
    "id": "apostle7",
    "name": "셰럼",
    "title": "순수 · 탱커",
    "temper": "sun",
    "role": "tank",
    "row": "front",
    "hp": 125,
    "atk": 8.13,
    "defP": 4.230833333333333,
    "defM": 4.230833333333333,
    "attackType": "마법",
    "spMax": 350,
    "sp0": 175,
    "spr": 25,
    "ultCd": 40,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%85%B0%EB%9F%BC.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 7
    },
    "bio": "저학년 7회 받는 피해 감소 3%를 공통 효과로 구현. 받는 회복량 증가·고학년 치명타 감소는 미구현",
    "join": "셰럼 합류!",
    "passive": null,
    "adlib": {
      "name": "위치 아카이브",
      "fx": [
        {
          "k": "buff",
          "to": "aAll",
          "s": "guard",
          "v": 0.03,
          "d": 10
        }
      ]
    },
    "ult": {
      "name": "생생한 흑역사",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 1.8
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "weak",
          "v": 0.1,
          "d": 6
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 받는 피해 -3% (7회 10초)",
      "적 전체 피해 180% / 적 전체 공격력 -10% 6초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 받는 피해 -3% (7회 10초)",
      "적 전체 피해 180% / 적 전체 공격력 -10% 6초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "생생한 흑역사",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle8": {
    "id": "apostle8",
    "name": "다야",
    "title": "순수 · 딜러",
    "temper": "sun",
    "role": "dealer",
    "row": "back",
    "hp": 61,
    "atk": 14.36,
    "defP": 2.9283333333333332,
    "defM": 3.06,
    "attackType": "마법",
    "spMax": 370,
    "sp0": 0,
    "spr": 24,
    "ultCd": 40,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%8B%A4%EC%95%BC.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 8
    },
    "bio": "쓰라림 무작위 2~6명을 전체로. 고학년 기절은 어사이드 2단계 효과라 뺌",
    "join": "다야 합류!",
    "passive": null,
    "adlib": {
      "name": "다이아 피어스",
      "fx": [
        {
          "k": "dmg",
          "to": "e1",
          "m": 1.6
        },
        {
          "k": "bleed",
          "to": "eAll",
          "m": 0.15,
          "d": 5
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "healDown",
          "v": 0.3,
          "d": 5
        }
      ]
    },
    "ult": {
      "name": "다이아 브레...츄!",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 2
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 1명 피해 160% / 적 전체 출혈 15%, 회복량 -30% 5초",
      "적 전체 피해 200%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 1명 피해 160% / 적 전체 출혈 15%, 회복량 -30% 5초",
      "적 전체 피해 200%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "다이아 브레...츄!",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle9": {
    "id": "apostle9",
    "name": "뮤트",
    "title": "순수 · 서포터",
    "temper": "sun",
    "role": "support",
    "row": "back",
    "hp": 100,
    "atk": 10.535,
    "defP": 3.825833333333333,
    "defM": 3.825833333333333,
    "attackType": "마법",
    "spMax": 480,
    "sp0": 0,
    "spr": 15,
    "ultCd": 45,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%AE%A4%ED%8A%B8.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 9
    },
    "bio": "고학년 SP 최대치 10%/초 10초를 공통 지속 회복으로 구현. 원작 고학년 쿨타임 45초를 데모 시간으로 13.5초 축약. 홀로그램 포위·침묵·강화 평타는 미구현",
    "join": "뮤트 합류!",
    "passive": null,
    "adlib": {
      "name": "웹트래핑",
      "fx": [
        {
          "k": "debuff",
          "to": "e1",
          "s": "weak",
          "v": 0.25,
          "d": 5
        }
      ]
    },
    "ult": {
      "name": "기초적인 해킹",
      "fx": [
        {
          "k": "buff",
          "to": "aAll",
          "s": "sprPct",
          "v": 0.1,
          "d": 10
        },
        {
          "k": "debuff",
          "to": "e1",
          "s": "vuln",
          "v": 0.32,
          "d": 10
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 1명 공격력 -25% 5초",
      "아군 전체 SP 초당 10% 회복 10초 / 적 1명 받는 피해 +32% 10초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 1명 공격력 -25% 5초",
      "아군 전체 SP 초당 10% 회복 10초 / 적 1명 받는 피해 +32% 10초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "기초적인 해킹",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle10": {
    "id": "apostle10",
    "name": "레비(졸업)",
    "title": "활발 · 탱커",
    "temper": "gale",
    "role": "tank",
    "row": "front",
    "hp": 144,
    "atk": 11.315,
    "defP": 4.365833333333334,
    "defM": 4.5008333333333335,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 0,
    "spr": 25,
    "ultCd": 30,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%A0%88%EB%B9%84(%EC%A1%B8%EC%97%85).webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 10
    },
    "bio": "디버프 면역·최대 HP 증가 뺌",
    "join": "레비(졸업) 합류!",
    "passive": null,
    "adlib": {
      "name": "패기 가득한 인재",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 0.8
        },
        {
          "k": "heal",
          "to": "self",
          "p": 0.2
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "weak",
          "v": 0.2,
          "d": 5
        }
      ]
    },
    "ult": {
      "name": "열정 넘치는 신입",
      "fx": [
        {
          "k": "dmg",
          "to": "e1",
          "m": 2.5
        },
        {
          "k": "sp",
          "to": "eAll",
          "v": -30
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 80% / 자신 회복 최대 체력의 20% / 적 전체 공격력 -20% 5초",
      "적 1명 피해 250% / 적 전체 SP -30"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 80% / 자신 회복 최대 체력의 20% / 적 전체 공격력 -20% 5초",
      "적 1명 피해 250% / 적 전체 SP -30"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "열정 넘치는 신입",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle11": {
    "id": "apostle11",
    "name": "루포",
    "title": "활발 · 딜러",
    "temper": "gale",
    "role": "dealer",
    "row": "mid",
    "hp": 53,
    "atk": 8.79,
    "defP": 2.26,
    "defM": 2.1308333333333334,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 0,
    "spr": 23,
    "ultCd": 34,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%A3%A8%ED%8F%AC.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 11
    },
    "bio": "받는 피해 감소를 보호막으로, 넉백 뺌",
    "join": "루포 합류!",
    "passive": null,
    "adlib": {
      "name": "루포류 신속베기",
      "fx": [
        {
          "k": "dmg",
          "to": "eBack",
          "m": 1.8
        },
        {
          "k": "bleed",
          "to": "eBack",
          "m": 0.2,
          "d": 5
        },
        {
          "k": "debuff",
          "to": "eBack",
          "s": "healDown",
          "v": 0.3,
          "d": 5
        }
      ]
    },
    "ult": {
      "name": "오의 여우회전!",
      "fx": [
        {
          "k": "dmg",
          "to": "eBack",
          "m": 3
        },
        {
          "k": "shield",
          "to": "self",
          "p": 0.15,
          "d": 6
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 뒷열 1명 피해 180% / 적 뒷열 1명 출혈 20%, 회복량 -30% 5초",
      "적 뒷열 1명 피해 300% / 자신 보호막 시전자 최대 체력의 15%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 뒷열 1명 피해 180% / 적 뒷열 1명 출혈 20%, 회복량 -30% 5초",
      "적 뒷열 1명 피해 300% / 자신 보호막 시전자 최대 체력의 15%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "오의 여우회전!",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle12": {
    "id": "apostle12",
    "name": "두두",
    "title": "활발 · 서포터",
    "temper": "gale",
    "role": "support",
    "row": "front",
    "hp": 138,
    "atk": 12.875,
    "defP": 3.9608333333333334,
    "defM": 4.770833333333333,
    "attackType": "물리",
    "spMax": 200,
    "sp0": 0,
    "spr": 25,
    "ultCd": 25,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%91%90%EB%91%90.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 12
    },
    "bio": "버프 해제·해제 시 SP 회복 뺌. 넉백 뺌",
    "join": "두두 합류!",
    "passive": null,
    "adlib": {
      "name": "안아두…!",
      "fx": [
        {
          "k": "sp",
          "to": "e1",
          "v": -40
        }
      ]
    },
    "ult": {
      "name": "놀아두!!",
      "fx": [
        {
          "k": "shield",
          "to": "self",
          "p": 0.3,
          "d": 6
        },
        {
          "k": "stun",
          "to": "eBack",
          "d": 1.5
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "weak",
          "v": 0.15,
          "d": 5
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 1명 SP -40",
      "자신 보호막 시전자 최대 체력의 30% / 적 뒷열 1명 기절 1.5초 / 적 전체 공격력 -15% 5초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 1명 SP -40",
      "자신 보호막 시전자 최대 체력의 30% / 적 뒷열 1명 기절 1.5초 / 적 전체 공격력 -15% 5초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "놀아두!!",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle13": {
    "id": "apostle13",
    "name": "스노키",
    "title": "우울 · 탱커",
    "temper": "shade",
    "role": "tank",
    "row": "front",
    "hp": 131,
    "atk": 10.49,
    "defP": 4.095833333333333,
    "defM": 3.825833333333333,
    "attackType": "물리",
    "spMax": 360,
    "sp0": 210,
    "spr": 30,
    "ultCd": 48,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%8A%A4%EB%85%B8%ED%82%A4.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 13
    },
    "bio": "전열 보호막을 자신 보호막으로. 받는 물리 피해 증가를 받는 피해 증가로. 넉백 뺌",
    "join": "스노키 합류!",
    "passive": null,
    "adlib": {
      "name": "불법 두유",
      "fx": [
        {
          "k": "shield",
          "to": "self",
          "p": 0.3,
          "d": 6
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "vuln",
          "v": 0.15,
          "d": 5
        }
      ]
    },
    "ult": {
      "name": "구역 점거",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 1.5
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "자신 보호막 시전자 최대 체력의 30% / 적 전체 받는 피해 +15% 5초",
      "적 전체 피해 150%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "자신 보호막 시전자 최대 체력의 30% / 적 전체 받는 피해 +15% 5초",
      "적 전체 피해 150%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "구역 점거",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle14": {
    "id": "apostle14",
    "name": "림",
    "title": "우울 · 딜러",
    "temper": "shade",
    "role": "dealer",
    "row": "front",
    "hp": 108,
    "atk": 8.81,
    "defP": 3.7258333333333336,
    "defM": 3.3225,
    "attackType": "물리",
    "spMax": 380,
    "sp0": 180,
    "spr": 24,
    "ultCd": 56,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%A6%BC.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 14
    },
    "bio": "넉백 뺌",
    "join": "림 합류!",
    "passive": null,
    "adlib": {
      "name": "스크래치 사이드",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 1.2
        },
        {
          "k": "heal",
          "to": "self",
          "p": 0.1
        },
        {
          "k": "bleed",
          "to": "eAll",
          "m": 0.12,
          "d": 5
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "healDown",
          "v": 0.3,
          "d": 5
        }
      ]
    },
    "ult": {
      "name": "그림 하베스트",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 2
        },
        {
          "k": "heal",
          "to": "self",
          "p": 0.15
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 120% / 자신 회복 최대 체력의 10% / 적 전체 출혈 12%, 회복량 -30% 5초",
      "적 전체 피해 200% / 자신 회복 최대 체력의 15%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 120% / 자신 회복 최대 체력의 10% / 적 전체 출혈 12%, 회복량 -30% 5초",
      "적 전체 피해 200% / 자신 회복 최대 체력의 15%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "그림 하베스트",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle15": {
    "id": "apostle15",
    "name": "키샤",
    "title": "우울 · 서포터",
    "temper": "shade",
    "role": "support",
    "row": "mid",
    "hp": 100,
    "atk": 11.315,
    "defP": 4.095833333333333,
    "defM": 4.095833333333333,
    "attackType": "마법",
    "spMax": 370,
    "sp0": 300,
    "spr": 35,
    "ultCd": 26,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%ED%82%A4%EC%83%A4.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 15
    },
    "bio": "팬 서비스 뺌. 공격력 감소(고학년 종료 시)를 바로 적용",
    "join": "키샤 합류!",
    "passive": null,
    "adlib": {
      "name": "궁극의 멜로디",
      "fx": [
        {
          "k": "buff",
          "to": "aAll",
          "s": "atk",
          "v": 0.2,
          "d": 6
        },
        {
          "k": "heal",
          "to": "aAll",
          "p": 0.1
        }
      ]
    },
    "ult": {
      "name": "고! 고! 러브 스테이지!",
      "fx": [
        {
          "k": "dmg",
          "to": "eLow",
          "m": 2
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "weak",
          "v": 0.2,
          "d": 5
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 공격력 +20% 6초 / 아군 전체 회복 최대 체력의 10%",
      "체력 낮은 적 1명 피해 200% / 적 전체 공격력 -20% 5초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 공격력 +20% 6초 / 아군 전체 회복 최대 체력의 10%",
      "체력 낮은 적 1명 피해 200% / 적 전체 공격력 -20% 5초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "고! 고! 러브 스테이지!",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle16": {
    "id": "apostle16",
    "name": "비비",
    "title": "순수 · 탱커",
    "temper": "sun",
    "role": "tank",
    "row": "front",
    "hp": 151,
    "atk": 10.395,
    "defP": 3.9908333333333332,
    "defM": 5.850833333333333,
    "attackType": "마법",
    "spMax": 300,
    "sp0": 40,
    "spr": 20,
    "ultCd": 30,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%B9%84%EB%B9%84.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 16
    },
    "bio": "보호막 파괴 시 범위 피해·방어력 감소를 받는 피해 증가로. 도발 뺌. 강화 공격의 자기 회복을 패시브로. 시작 SP 40/300",
    "join": "비비 합류!",
    "passive": {
      "name": "흡혈 공격",
      "on": "atk",
      "chance": 0.3,
      "fx": [
        {
          "k": "heal",
          "to": "self",
          "p": 0.15
        }
      ]
    },
    "adlib": {
      "name": "소녀에게 오시려구요?",
      "fx": [
        {
          "k": "shield",
          "to": "self",
          "p": 0.45,
          "d": 6,
          "endFx": [
            {
              "k": "dmg",
              "to": "eAll",
              "m": 3.78
            },
            {
              "k": "debuff",
              "to": "eAll",
              "s": "vuln",
              "v": 0.2,
              "d": 16
            }
          ]
        }
      ]
    },
    "ult": {
      "name": "퀵실버랜스",
      "fx": [
        {
          "k": "dmg",
          "to": "eBack",
          "m": 3
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "weak",
          "v": 0.125,
          "d": 7
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "자신 보호막 45% 6초, 끝나면 피해 378%·방어력 감소",
      "적 뒷열 1명 피해 300% / 적 전체 공격력 -12.5% 7초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "자신 보호막 45% 6초, 끝나면 피해 378%·방어력 감소",
      "적 뒷열 1명 피해 300% / 적 전체 공격력 -12.5% 7초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "퀵실버랜스",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle17": {
    "id": "apostle17",
    "name": "아일라",
    "title": "순수 · 서포터",
    "temper": "sun",
    "role": "support",
    "row": "mid",
    "hp": 106,
    "atk": 11.315,
    "defP": 3.9608333333333334,
    "defM": 3.9608333333333334,
    "attackType": "마법",
    "spMax": 350,
    "sp0": 250,
    "spr": 25,
    "ultCd": 60,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%95%84%EC%9D%BC%EB%9D%BC.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 17
    },
    "bio": "화산 보호막(아군 전체)을 그대로, 보호막 파괴 시 주는 피해 감소를 공격 감소로. 대분화(공격 속도)만 남기고 화상 · 기절 뺌. 시작 SP 250/350이라 첫 보호막이 빠름",
    "join": "아일라 합류!",
    "passive": {
      "name": "돌봄",
      "on": "atk",
      "chance": 0.3,
      "fx": [
        {
          "k": "heal",
          "to": "aLow",
          "p": 0.1
        }
      ]
    },
    "adlib": {
      "name": "휴가 중 잠적",
      "fx": [
        {
          "k": "shield",
          "to": "aAll",
          "p": 0.9,
          "d": 8,
          "endFx": [
            {
              "k": "dmg",
              "to": "eAll",
              "m": 1.88
            },
            {
              "k": "debuff",
              "to": "eAll",
              "s": "weak",
              "v": 0.5,
              "d": 6
            }
          ]
        }
      ]
    },
    "ult": {
      "name": "활활화산",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 1.5
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "aspd",
          "v": 0.3,
          "d": 8
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 보호막 90% 8초, 끝나면 피해 188%·공격력 감소",
      "적 전체 피해 150% / 아군 전체 공격 속도 +30% 8초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 보호막 90% 8초, 끝나면 피해 188%·공격력 감소",
      "적 전체 피해 150% / 아군 전체 공격 속도 +30% 8초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "활활화산",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle18": {
    "id": "apostle18",
    "name": "비비(신성)",
    "title": "공명 · 딜러",
    "temper": "prism",
    "role": "dealer",
    "row": "mid",
    "hp": 106,
    "atk": 14.435,
    "defP": 4.5008333333333335,
    "defM": 4.5008333333333335,
    "attackType": "마법",
    "spMax": 400,
    "sp0": 300,
    "spr": 25,
    "ultCd": 60,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%B9%84%EB%B9%84(%EC%8B%A0%EC%84%B1).webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 18
    },
    "bio": "주변 아군 공격력 증가를 전체로. 신성 · 가피해 증가를 공격 증가로, 방어력 감소를 받는 피해 증가로. 무적 · 치명 관련 뺌. 공명 성격(영입할 때 성격 선택). 시작 SP 300/400",
    "join": "비비(신성) 합류!",
    "passive": {
      "name": "세 번째 일격",
      "on": "atk",
      "chance": 0.33,
      "fx": [
        {
          "k": "dmg",
          "to": "e1",
          "m": 2
        }
      ]
    },
    "adlib": {
      "name": "작은 뜻이 빛이 되어",
      "fx": [
        {
          "k": "buff",
          "to": "aAll",
          "s": "atk",
          "v": 0.6,
          "d": 8
        },
        {
          "k": "dmg",
          "to": "eAll",
          "m": 2.5
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "weak",
          "v": 0.15,
          "d": 8
        }
      ]
    },
    "ult": {
      "name": "모든 이를 굽어살피리",
      "fx": [
        {
          "k": "buff",
          "to": "aAll",
          "s": "out",
          "v": 0.75,
          "d": 25
        },
        {
          "k": "dmg",
          "to": "eAll",
          "m": 4.31
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "defDown",
          "v": 8.25,
          "d": 12
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 공격력 +60% 8초 / 적 전체 피해 250% / 적 전체 공격력 -15% 8초",
      "아군 전체 주는 피해 +75% 25초 / 적 전체 피해 431% / 적 전체 방어력 -9900 12초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 공격력 +60% 8초 / 적 전체 피해 250% / 적 전체 공격력 -15% 8초",
      "아군 전체 주는 피해 +75% 25초 / 적 전체 피해 431% / 적 전체 방어력 -9900 12초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "모든 이를 굽어살피리",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle19": {
    "id": "apostle19",
    "name": "우로스",
    "title": "공명 · 서포터",
    "temper": "prism",
    "role": "support",
    "row": "back",
    "hp": 119,
    "atk": 14.7095,
    "defP": 4.230833333333333,
    "defM": 4.230833333333333,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 200,
    "spr": 25,
    "ultCd": 40,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%9A%B0%EB%A1%9C%EC%8A%A4.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 19
    },
    "bio": "영역 안 공격력 부여를 아군 전체 공격 증가로. 같은 성격 아군 1명당 추가 피해는 고른 성격 기준. 무적 뺌. 물리 서포터라 공격 ×1.3. 시작 SP 200/400",
    "join": "우로스 합류!",
    "passive": {
      "name": "소환 공격",
      "on": "atk",
      "chance": 0.25,
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 1.2,
          "perSame": 0.2
        }
      ]
    },
    "adlib": {
      "name": "순환",
      "fx": [
        {
          "k": "buff",
          "to": "aAll",
          "s": "atkShare",
          "v": 0.35,
          "d": 10
        },
        {
          "k": "buff",
          "to": "self",
          "s": "out",
          "v": 0.5,
          "d": 10
        }
      ]
    },
    "ult": {
      "name": "압도",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 1.8,
          "perSame": 0.29
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 시전자 공격력의 35% 공유 10초 / 자신 주는 피해 +50% 10초",
      "적 전체 피해 180% (같은 성격 아군 1명당 +29%)"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 시전자 공격력의 35% 공유 10초 / 자신 주는 피해 +50% 10초",
      "적 전체 피해 180% (같은 성격 아군 1명당 +29%)"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "압도",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle20": {
    "id": "apostle20",
    "name": "란",
    "title": "순수 · 딜러",
    "temper": "sun",
    "role": "dealer",
    "row": "back",
    "hp": 100,
    "atk": 12.875,
    "defP": 4.095833333333333,
    "defM": 4.230833333333333,
    "attackType": "마법",
    "spMax": 390,
    "sp0": 270,
    "spr": 30,
    "ultCd": 12,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%9E%80.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 20
    },
    "bio": "늑대 표식(지속 피해 · 피해량 감소)을 쓰라림(회복 감소 없음)과 공격 감소로. 고학년 추가 사용 뺌. 시작 SP 210/390",
    "join": "란 합류!",
    "passive": {
      "name": "네 번째 일격",
      "on": "atk",
      "chance": 0.25,
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 2.4
        }
      ]
    },
    "adlib": {
      "name": "아랑의 여유",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 2
        },
        {
          "k": "bleed",
          "to": "eAll",
          "m": 0.3,
          "d": 10
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "weak",
          "v": 0.2,
          "d": 10
        }
      ]
    },
    "ult": {
      "name": "몰이 사냥",
      "fx": [
        {
          "k": "dmg",
          "to": "eLow",
          "m": 4
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 200% / 적 전체 출혈 30% 10초 / 적 전체 공격력 -20% 10초",
      "체력 낮은 적 1명 피해 400%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 200% / 적 전체 출혈 30% 10초 / 적 전체 공격력 -20% 10초",
      "체력 낮은 적 1명 피해 400%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "몰이 사냥",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle21": {
    "id": "apostle21",
    "name": "스패럿",
    "title": "순수 · 서포터",
    "temper": "sun",
    "role": "support",
    "row": "back",
    "hp": 87,
    "atk": 11.315,
    "defP": 3.6908333333333334,
    "defM": 3.6908333333333334,
    "attackType": "물리",
    "spMax": 300,
    "sp0": 0,
    "spr": 35,
    "ultCd": 9,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%8A%A4%ED%8C%A8%EB%9F%BF.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 21
    },
    "bio": "낮은 아군 5명 회복을 전체 회복으로, 해적의 낙인 · 넉백 뺌. 강화 공격 소음(SP 감소)을 패시브로",
    "join": "스패럿 합류!",
    "passive": {
      "name": "소음",
      "on": "atk",
      "chance": 0.25,
      "fx": [
        {
          "k": "dmg",
          "to": "e1",
          "m": 3.2
        },
        {
          "k": "sp",
          "to": "e1",
          "v": -20
        }
      ]
    },
    "adlib": {
      "name": "오늘은 저 녀석이다!",
      "fx": [
        {
          "k": "dmg",
          "to": "eLow",
          "m": 2
        },
        {
          "k": "heal",
          "to": "aAll",
          "p": 0.15
        }
      ]
    },
    "ult": {
      "name": "야아알~! 돌격!",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 2.5
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "체력 낮은 적 1명 피해 200% / 아군 전체 회복 최대 체력의 15%",
      "적 전체 피해 250%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "체력 낮은 적 1명 피해 200% / 아군 전체 회복 최대 체력의 15%",
      "적 전체 피해 250%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "야아알~! 돌격!",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle22": {
    "id": "apostle22",
    "name": "에르핀",
    "title": "순수 · 딜러",
    "temper": "sun",
    "role": "dealer",
    "row": "back",
    "hp": 44,
    "atk": 11.99,
    "defP": 2.9283333333333332,
    "defM": 3.06,
    "attackType": "마법",
    "spMax": 400,
    "sp0": 0,
    "spr": 20,
    "ultCd": 44,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%97%90%EB%A5%B4%ED%95%80.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 22
    },
    "bio": "무작위 적 범위 피해를 전체 피해로. 강화 공격(확률 SP 회복)을 패시브로. 고학년 무적·주는 피해 감소는 어사이드 2단계 효과라 뺌",
    "join": "에르핀 합류!",
    "passive": {
      "name": "강화 공격",
      "on": "atk",
      "chance": 0.25,
      "fx": [
        {
          "k": "sp",
          "to": "self",
          "v": 50
        }
      ]
    },
    "adlib": {
      "name": "마력탄 폭주",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 1.4
        }
      ]
    },
    "ult": {
      "name": "돌겨어어어!!! 억…?",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 2.2
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 140%",
      "적 전체 피해 220%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 140%",
      "적 전체 피해 220%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "돌겨어어어!!! 억…?",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle23": {
    "id": "apostle23",
    "name": "에르핀(왕도)",
    "title": "순수 · 딜러",
    "temper": "sun",
    "role": "dealer",
    "row": "mid",
    "hp": 119,
    "atk": 15.215,
    "defP": 4.5008333333333335,
    "defM": 4.5008333333333335,
    "attackType": "마법",
    "spMax": 600,
    "sp0": 400,
    "spr": 40,
    "ultCd": 60,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%97%90%EB%A5%B4%ED%95%80(%EC%99%95%EB%8F%84).webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 23
    },
    "bio": "마력 난타: 최대 600 SP를 정규화하여 발당 20 소모/처치당 10 회복, 시전 중 받는 피해 60% 감소, 종료 시 HP 20% 회복. 타격범위와 피해계수(0.65)는 데모 근사. 고학년 무적 미구현. 능력치 배율은 가안",
    "join": "에르핀(왕도) 합류!",
    "passive": null,
    "adlib": {
      "name": "마력 난타",
      "fx": [
        {
          "k": "barrage",
          "to": "e1",
          "m": 4.9399999999999995,
          "cost": 20,
          "interval": 0.2,
          "killSP": 10
        }
      ]
    },
    "ult": {
      "name": "에르피엔 펀치",
      "fx": [
        {
          "k": "buff",
          "to": "self",
          "s": "out",
          "v": 0.6,
          "d": 25
        },
        {
          "k": "dmg",
          "to": "eAll",
          "m": 4
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "SP를 쓰며 연사: 한 발 760%, 0.2초 간격, 처치 시 SP 회복, 시전 중 받는 피해 -60%",
      "자신 주는 피해 +60% 25초 / 적 전체 피해 400%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "SP를 쓰며 연사: 한 발 760%, 0.2초 간격, 처치 시 SP 회복, 시전 중 받는 피해 -60%",
      "자신 주는 피해 +60% 25초 / 적 전체 피해 400%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "에르피엔 펀치",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle24": {
    "id": "apostle24",
    "name": "티그",
    "title": "활발 · 딜러",
    "temper": "gale",
    "role": "dealer",
    "row": "front",
    "hp": 116,
    "atk": 10.41,
    "defP": 3.4583333333333335,
    "defM": 2.665,
    "attackType": "물리",
    "spMax": 590,
    "sp0": 0,
    "spr": 14,
    "ultCd": 20,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%ED%8B%B0%EA%B7%B8.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 24
    },
    "bio": "오버드라이브 상태를 공격·공속 증가로 (실제 효과 확인 필요). 무적은 어사이드 2단계 효과라 뺌",
    "join": "티그 합류!",
    "passive": null,
    "adlib": {
      "name": "소닉 블레이드",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 1.6
        }
      ]
    },
    "ult": {
      "name": "오버드라이브",
      "fx": [
        {
          "k": "buff",
          "to": "self",
          "s": "atk",
          "v": 0.5,
          "d": 8
        },
        {
          "k": "buff",
          "to": "self",
          "s": "aspd",
          "v": 0.3,
          "d": 8
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 160%",
      "자신 공격력 +50% 8초 / 자신 공격 속도 +30% 8초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 160%",
      "자신 공격력 +50% 8초 / 자신 공격 속도 +30% 8초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "오버드라이브",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle25": {
    "id": "apostle25",
    "name": "나이아",
    "title": "순수 · 서포터",
    "temper": "sun",
    "role": "support",
    "row": "mid",
    "hp": 42,
    "atk": 11.18,
    "defP": 2.7925,
    "defM": 2.9225,
    "attackType": "마법",
    "spMax": 240,
    "sp0": 0,
    "spr": 42,
    "ultCd": 25,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%82%98%EC%9D%B4%EC%95%84.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 25
    },
    "bio": "공통 효과로 근사",
    "join": "나이아 합류!",
    "passive": null,
    "adlib": {
      "name": "그게 씻은거야?",
      "fx": [
        {
          "k": "heal",
          "to": "aLow",
          "p": 0.5
        }
      ]
    },
    "ult": {
      "name": "물의 세례를 받아라!",
      "fx": [
        {
          "k": "heal",
          "to": "aAll",
          "p": 0.3
        },
        {
          "k": "dmg",
          "to": "eAll",
          "m": 4.3
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 1명 회복 최대 체력의 50%",
      "아군 전체 회복 최대 체력의 30% / 적 전체 피해 430%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 1명 회복 최대 체력의 50%",
      "아군 전체 회복 최대 체력의 30% / 적 전체 피해 430%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "물의 세례를 받아라!",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle26": {
    "id": "apostle26",
    "name": "라이카",
    "title": "순수 · 딜러",
    "temper": "sun",
    "role": "dealer",
    "row": "front",
    "hp": 125,
    "atk": 12.095,
    "defP": 3.9608333333333334,
    "defM": 3.9608333333333334,
    "attackType": "물리",
    "spMax": 510,
    "sp0": 390,
    "spr": 30,
    "ultCd": 32,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%9D%BC%EC%9D%B4%EC%B9%B4.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 26
    },
    "bio": "공통 효과로 근사",
    "join": "라이카 합류!",
    "passive": null,
    "adlib": {
      "name": "급속 충전!",
      "fx": [
        {
          "k": "buff",
          "to": "aAll",
          "s": "guard",
          "v": 0.48,
          "d": 12
        }
      ]
    },
    "ult": {
      "name": "원격 충전!!",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 13.25
        },
        {
          "k": "stun",
          "to": "eAll",
          "d": 3
        },
        {
          "k": "buff",
          "to": "self",
          "s": "aspd",
          "v": 0.42,
          "d": 12
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 받는 피해 -48% (12초)",
      "적 전체 피해 1325% / 적 전체 기절 3초 / 자신 공격 속도 +42% 12초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 받는 피해 -48% (12초)",
      "적 전체 피해 1325% / 적 전체 기절 3초 / 자신 공격 속도 +42% 12초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "원격 충전!!",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle27": {
    "id": "apostle27",
    "name": "오팔",
    "title": "순수 · 서포터",
    "temper": "sun",
    "role": "support",
    "row": "mid",
    "hp": 74,
    "atk": 8.195,
    "defP": 3.6908333333333334,
    "defM": 3.6908333333333334,
    "attackType": "물리",
    "spMax": 360,
    "sp0": 90,
    "spr": 30,
    "ultCd": 30,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%98%A4%ED%8C%94.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 27
    },
    "bio": "공통 효과로 근사",
    "join": "오팔 합류!",
    "passive": null,
    "adlib": {
      "name": "가십 드래곤",
      "fx": [
        {
          "k": "buff",
          "to": "aAll",
          "s": "out",
          "v": 0.46,
          "d": 10
        },
        {
          "k": "heal",
          "to": "aAll",
          "p": 0.15
        }
      ]
    },
    "ult": {
      "name": "오팔 파우더",
      "fx": [
        {
          "k": "shield",
          "to": "aAll",
          "p": 0.39,
          "d": 6
        },
        {
          "k": "sp",
          "to": "eAll",
          "v": -25
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 주는 피해 +46% 10초 / 아군 전체 회복 최대 체력의 15%",
      "아군 전체 보호막 시전자 최대 체력의 39% / 적 전체 SP -25"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 주는 피해 +46% 10초 / 아군 전체 회복 최대 체력의 15%",
      "아군 전체 보호막 시전자 최대 체력의 39% / 적 전체 SP -25"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "오팔 파우더",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle28": {
    "id": "apostle28",
    "name": "캐시",
    "title": "순수 · 딜러",
    "temper": "sun",
    "role": "dealer",
    "row": "back",
    "hp": 100,
    "atk": 12.875,
    "defP": 3.825833333333333,
    "defM": 3.825833333333333,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 150,
    "spr": 20,
    "ultCd": 24,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%BA%90%EC%8B%9C.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 28
    },
    "bio": "공통 효과로 근사",
    "join": "캐시 합류!",
    "passive": null,
    "adlib": {
      "name": "바삭 지짐이",
      "fx": [
        {
          "k": "debuff",
          "to": "eAll",
          "s": "vuln",
          "v": 0.24,
          "d": 8
        },
        {
          "k": "dmg",
          "to": "eAll",
          "m": 11.5
        }
      ]
    },
    "ult": {
      "name": "점프 스케어",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 9.6
        },
        {
          "k": "stun",
          "to": "e1",
          "d": 2
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 받는 피해 +24% 8초 / 적 전체 피해 1150%",
      "적 전체 피해 960% / 적 1명 기절 2초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 받는 피해 +24% 8초 / 적 전체 피해 1150%",
      "적 전체 피해 960% / 적 1명 기절 2초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "점프 스케어",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle29": {
    "id": "apostle29",
    "name": "헤일리",
    "title": "순수 · 딜러",
    "temper": "sun",
    "role": "dealer",
    "row": "mid",
    "hp": 96,
    "atk": 12.065,
    "defP": 3.1508333333333334,
    "defM": 3.2525,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 340,
    "spr": 30,
    "ultCd": 36,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%ED%97%A4%EC%9D%BC%EB%A6%AC.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 29
    },
    "bio": "공통 효과로 근사",
    "join": "헤일리 합류!",
    "passive": null,
    "adlib": {
      "name": "논 그라타",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 5.64
        },
        {
          "k": "bleed",
          "to": "eAll",
          "m": 0.14,
          "d": 5
        }
      ]
    },
    "ult": {
      "name": "플랜 B",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 10.43
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "weak",
          "v": 0.2,
          "d": 10
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 564% / 적 전체 출혈 14% 5초",
      "적 전체 피해 1043% / 적 전체 공격력 -20% 10초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 564% / 적 전체 출혈 14% 5초",
      "적 전체 피해 1043% / 적 전체 공격력 -20% 10초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "플랜 B",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle30": {
    "id": "apostle30",
    "name": "마요(멋짐)",
    "title": "순수 · 딜러",
    "temper": "sun",
    "role": "dealer",
    "row": "mid",
    "hp": 100,
    "atk": 12.875,
    "defP": 3.9608333333333334,
    "defM": 3.9608333333333334,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 120,
    "spr": 40,
    "ultCd": 22,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%A7%88%EC%9A%94(%EB%A9%8B%EC%A7%90).webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 30
    },
    "bio": "공통 효과로 근사",
    "join": "마요(멋짐) 합류!",
    "passive": null,
    "adlib": {
      "name": "최강의 수집품임.",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 3.85
        },
        {
          "k": "buff",
          "to": "self",
          "s": "aspd",
          "v": 0.6,
          "d": 8
        }
      ]
    },
    "ult": {
      "name": "비장의 수단임.",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 12.7
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "weak",
          "v": 0.2,
          "d": 6
        },
        {
          "k": "stun",
          "to": "e1",
          "d": 3
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 385% / 자신 공격 속도 +60% 8초",
      "적 전체 피해 1270% / 적 전체 공격력 -20% 6초 / 적 1명 기절 3초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 385% / 자신 공격 속도 +60% 8초",
      "적 전체 피해 1270% / 적 전체 공격력 -20% 6초 / 적 1명 기절 3초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "비장의 수단임.",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle31": {
    "id": "apostle31",
    "name": "클로에",
    "title": "광기 · 탱커",
    "temper": "ember",
    "role": "tank",
    "row": "front",
    "hp": 160,
    "atk": 11.975,
    "defP": 4.258333333333334,
    "defM": 5.5808333333333335,
    "attackType": "마법",
    "spMax": 400,
    "sp0": 240,
    "spr": 16,
    "ultCd": 50,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%ED%81%B4%EB%A1%9C%EC%97%90.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 31
    },
    "bio": "공통 효과로 근사",
    "join": "클로에 합류!",
    "passive": null,
    "adlib": {
      "name": "메리 고 라운드",
      "fx": [
        {
          "k": "shield",
          "to": "self",
          "p": 0.89,
          "d": 6
        }
      ]
    },
    "ult": {
      "name": "쁘띠 세바스티안",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 10.5
        },
        {
          "k": "stun",
          "to": "eAll",
          "d": 1
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "자신 보호막 시전자 최대 체력의 89%",
      "적 전체 피해 1050% / 적 전체 기절 1초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "자신 보호막 시전자 최대 체력의 89%",
      "적 전체 피해 1050% / 적 전체 기절 1초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "쁘띠 세바스티안",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle32": {
    "id": "apostle32",
    "name": "리뉴아",
    "title": "광기 · 딜러",
    "temper": "ember",
    "role": "dealer",
    "row": "mid",
    "hp": 106,
    "atk": 16.68,
    "defP": 3.825833333333333,
    "defM": 3.9608333333333334,
    "attackType": "물리",
    "spMax": 200,
    "sp0": 80,
    "spr": 40,
    "ultCd": 50,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%A6%AC%EB%89%B4%EC%95%84.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 32
    },
    "bio": "공통 효과로 근사",
    "join": "리뉴아 합류!",
    "passive": null,
    "adlib": {
      "name": "시공의 메아리",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 8.5
        },
        {
          "k": "dispel",
          "to": "eAll"
        },
        {
          "k": "buff",
          "to": "self",
          "s": "aspd",
          "v": 0.8,
          "d": 10
        }
      ]
    },
    "ult": {
      "name": "타임 브레이크",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 16.8
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "aspd",
          "v": 0.7,
          "d": 7
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "guard",
          "v": 0.3,
          "d": 10
        },
        {
          "k": "stun",
          "to": "eAll",
          "d": 3
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 850% / 적 전체 효과 1개 해제 / 자신 공격 속도 +80% 10초",
      "적 전체 피해 1680% / 아군 전체 공격 속도 +70% 7초 / 아군 전체 받는 피해 -30% (10초) / 적 전체 기절 3초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 850% / 적 전체 효과 1개 해제 / 자신 공격 속도 +80% 10초",
      "적 전체 피해 1680% / 아군 전체 공격 속도 +70% 7초 / 아군 전체 받는 피해 -30% (10초) / 적 전체 기절 3초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "타임 브레이크",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle33": {
    "id": "apostle33",
    "name": "벨리타",
    "title": "광기 · 딜러",
    "temper": "ember",
    "role": "dealer",
    "row": "back",
    "hp": 52,
    "atk": 11.115,
    "defP": 2.1308333333333334,
    "defM": 3.06,
    "attackType": "마법",
    "spMax": 350,
    "sp0": 0,
    "spr": 30,
    "ultCd": 33,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%B2%A8%EB%A6%AC%ED%83%80.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 33
    },
    "bio": "공통 효과로 근사",
    "join": "벨리타 합류!",
    "passive": null,
    "adlib": {
      "name": "디멘션 오브 위치",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 7.2
        }
      ]
    },
    "ult": {
      "name": "크림슨 레인",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 10.6
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 720%",
      "적 전체 피해 1060%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 720%",
      "적 전체 피해 1060%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "크림슨 레인",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle34": {
    "id": "apostle34",
    "name": "림(혼돈)",
    "title": "광기 · 딜러",
    "temper": "ember",
    "role": "dealer",
    "row": "back",
    "hp": 87,
    "atk": 13.655,
    "defP": 3.4208333333333334,
    "defM": 3.4208333333333334,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 250,
    "spr": 25,
    "ultCd": 22,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%A6%BC(%ED%98%BC%EB%8F%88).webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 34
    },
    "bio": "공통 효과로 근사",
    "join": "림(혼돈) 합류!",
    "passive": null,
    "adlib": {
      "name": "혼돈에 이끌림",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 10.5
        },
        {
          "k": "buff",
          "to": "self",
          "s": "aspd",
          "v": 0.3,
          "d": 12
        },
        {
          "k": "buff",
          "to": "self",
          "s": "out",
          "v": 0.1,
          "d": 12
        }
      ]
    },
    "ult": {
      "name": "차원의 눈",
      "fx": [
        {
          "k": "dmg",
          "to": "e1",
          "m": 16.5
        },
        {
          "k": "stun",
          "to": "e1",
          "d": 4
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 1050% / 자신 공격 속도 +30% 12초 / 자신 주는 피해 +10% 12초",
      "적 1명 피해 1650% / 적 1명 기절 4초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 1050% / 자신 공격 속도 +30% 12초 / 자신 주는 피해 +10% 12초",
      "적 1명 피해 1650% / 적 1명 기절 4초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "차원의 눈",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle35": {
    "id": "apostle35",
    "name": "리츠",
    "title": "광기 · 딜러",
    "temper": "ember",
    "role": "dealer",
    "row": "front",
    "hp": 125,
    "atk": 8.975,
    "defP": 3.1508333333333334,
    "defM": 4.095833333333333,
    "attackType": "물리",
    "spMax": 260,
    "sp0": 0,
    "spr": 20,
    "ultCd": 45,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%A6%AC%EC%B8%A0.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 35
    },
    "bio": "공통 효과로 근사",
    "join": "리츠 합류!",
    "passive": null,
    "adlib": {
      "name": "담금질",
      "fx": [
        {
          "k": "buff",
          "to": "self",
          "s": "guard",
          "v": 0.6,
          "d": 5
        },
        {
          "k": "dmg",
          "to": "eAll",
          "m": 2.35
        }
      ]
    },
    "ult": {
      "name": "벼리기",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 9.5
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "자신 받는 피해 -60% (5초) / 적 전체 피해 235%",
      "적 전체 피해 950%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "자신 받는 피해 -60% (5초) / 적 전체 피해 235%",
      "적 전체 피해 950%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "벼리기",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle36": {
    "id": "apostle36",
    "name": "이드",
    "title": "냉정 · 탱커",
    "temper": "frost",
    "role": "tank",
    "row": "front",
    "hp": 157,
    "atk": 12.095,
    "defP": 5.0408333333333335,
    "defM": 5.5808333333333335,
    "attackType": "마법",
    "spMax": 540,
    "sp0": 360,
    "spr": 24,
    "ultCd": 42,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%9D%B4%EB%93%9C.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 36
    },
    "bio": "공통 효과로 근사",
    "join": "이드 합류!",
    "passive": null,
    "adlib": {
      "name": "흐릿한 경계",
      "fx": [
        {
          "k": "shield",
          "to": "self",
          "p": 0.81,
          "d": 6
        },
        {
          "k": "shield",
          "to": "aAll",
          "p": 0.45,
          "d": 6
        }
      ]
    },
    "ult": {
      "name": "너와 나의 우주",
      "fx": [
        {
          "k": "buff",
          "to": "aAll",
          "s": "out",
          "v": 0.5,
          "d": 6
        },
        {
          "k": "dmg",
          "to": "eAll",
          "m": 6.08
        },
        {
          "k": "sp",
          "to": "eAll",
          "v": -35
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "자신 보호막 시전자 최대 체력의 81% / 아군 전체 보호막 시전자 최대 체력의 45%",
      "아군 전체 주는 피해 +50% 6초 / 적 전체 피해 608% / 적 전체 SP -35"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "자신 보호막 시전자 최대 체력의 81% / 아군 전체 보호막 시전자 최대 체력의 45%",
      "아군 전체 주는 피해 +50% 6초 / 적 전체 피해 608% / 적 전체 SP -35"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "너와 나의 우주",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle37": {
    "id": "apostle37",
    "name": "그윈",
    "title": "냉정 · 서포터",
    "temper": "frost",
    "role": "support",
    "row": "front",
    "hp": 100,
    "atk": 8.195,
    "defP": 3.6908333333333334,
    "defM": 3.6908333333333334,
    "attackType": "마법",
    "spMax": 450,
    "sp0": 270,
    "spr": 18,
    "ultCd": 40,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EA%B7%B8%EC%9C%88.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 37
    },
    "bio": "공통 효과로 근사",
    "join": "그윈 합류!",
    "passive": null,
    "adlib": {
      "name": "스노우포그",
      "fx": [
        {
          "k": "bleed",
          "to": "eAll",
          "m": 1.84,
          "d": 10
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "weak",
          "v": 0.15,
          "d": 4
        }
      ]
    },
    "ult": {
      "name": "극지귀가길",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 13.5
        },
        {
          "k": "bleed",
          "to": "eAll",
          "m": 0.15,
          "d": 4
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 출혈 184% 10초 / 적 전체 공격력 -15% 4초",
      "적 전체 피해 1350% / 적 전체 감전 15% 4초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 출혈 184% 10초 / 적 전체 공격력 -15% 4초",
      "적 전체 피해 1350% / 적 전체 감전 15% 4초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "극지귀가길",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle38": {
    "id": "apostle38",
    "name": "리코타",
    "title": "냉정 · 탱커",
    "temper": "frost",
    "role": "tank",
    "row": "front",
    "hp": 125,
    "atk": 11.315,
    "defP": 4.635833333333333,
    "defM": 4.635833333333333,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 300,
    "spr": 25,
    "ultCd": 30,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%A6%AC%EC%BD%94%ED%83%80.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 38
    },
    "bio": "공통 효과로 근사",
    "join": "리코타 합류!",
    "passive": null,
    "adlib": {
      "name": "리코타 풀코스",
      "fx": [
        {
          "k": "heal",
          "to": "aLow",
          "p": 0.33
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "out",
          "v": 0.3,
          "d": 6
        },
        {
          "k": "buff",
          "to": "self",
          "s": "guard",
          "v": 0.33,
          "d": 6
        }
      ]
    },
    "ult": {
      "name": "준비만전",
      "fx": [
        {
          "k": "dmg",
          "to": "e1",
          "m": 12
        },
        {
          "k": "heal",
          "to": "self",
          "p": 0.15
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 1명 회복 최대 체력의 33% / 아군 전체 주는 피해 +30% 6초 / 자신 받는 피해 -33% (6초)",
      "적 1명 피해 1200% / 자신 회복 최대 체력의 15%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 1명 회복 최대 체력의 33% / 아군 전체 주는 피해 +30% 6초 / 자신 받는 피해 -33% (6초)",
      "적 1명 피해 1200% / 자신 회복 최대 체력의 15%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "준비만전",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle39": {
    "id": "apostle39",
    "name": "멜루나",
    "title": "냉정 · 서포터",
    "temper": "frost",
    "role": "support",
    "row": "back",
    "hp": 43,
    "atk": 9.59,
    "defP": 2.265,
    "defM": 2.53,
    "attackType": "마법",
    "spMax": 400,
    "sp0": 0,
    "spr": 30,
    "ultCd": 20,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%A9%9C%EB%A3%A8%EB%82%98.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 39
    },
    "bio": "공통 효과로 근사",
    "join": "멜루나 합류!",
    "passive": null,
    "adlib": {
      "name": "올 때 멜루나~",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 7.2
        },
        {
          "k": "heal",
          "to": "aAll",
          "p": 0.3
        }
      ]
    },
    "ult": {
      "name": "멜론머스크 X",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 6
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 720% / 아군 전체 회복 최대 체력의 30%",
      "적 전체 피해 600%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 720% / 아군 전체 회복 최대 체력의 30%",
      "적 전체 피해 600%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "멜론머스크 X",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle40": {
    "id": "apostle40",
    "name": "아야",
    "title": "냉정 · 딜러",
    "temper": "frost",
    "role": "dealer",
    "row": "mid",
    "hp": 99,
    "atk": 12.8,
    "defP": 3.72,
    "defM": 3.8525,
    "attackType": "마법",
    "spMax": 480,
    "sp0": 400,
    "spr": 50,
    "ultCd": 20,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%95%84%EC%95%BC.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 40
    },
    "bio": "공통 효과로 근사",
    "join": "아야 합류!",
    "passive": null,
    "adlib": {
      "name": "싸락나비",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 2.7
        },
        {
          "k": "sp",
          "to": "self",
          "v": 20
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "weak",
          "v": 0.5,
          "d": 6
        }
      ]
    },
    "ult": {
      "name": "만개설화",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 6
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "vuln",
          "v": 0.75,
          "d": 10
        },
        {
          "k": "bleed",
          "to": "eAll",
          "m": 0.1,
          "d": 10
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 270% / 자신 SP +20 / 적 전체 공격력 -50% 6초",
      "적 전체 피해 600% / 적 전체 받는 피해 +75% 10초 / 적 전체 출혈 10% 10초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 270% / 자신 SP +20 / 적 전체 공격력 -50% 6초",
      "적 전체 피해 600% / 적 전체 받는 피해 +75% 10초 / 적 전체 출혈 10% 10초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "만개설화",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle41": {
    "id": "apostle41",
    "name": "우이",
    "title": "활발 · 서포터",
    "temper": "gale",
    "role": "support",
    "row": "mid",
    "hp": 71,
    "atk": 11.985,
    "defP": 3.1958333333333333,
    "defM": 3.3275,
    "attackType": "마법",
    "spMax": 420,
    "sp0": 180,
    "spr": 36,
    "ultCd": 30,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%9A%B0%EC%9D%B4.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 41
    },
    "bio": "공통 효과로 근사",
    "join": "우이 합류!",
    "passive": null,
    "adlib": {
      "name": "개굴비",
      "fx": [
        {
          "k": "heal",
          "to": "aAll",
          "p": 0.23
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "sprPct",
          "v": 0.028999999999999998,
          "d": 8
        },
        {
          "k": "dmg",
          "to": "eAll",
          "m": 3.5
        }
      ]
    },
    "ult": {
      "name": "말하는대로!",
      "fx": [
        {
          "k": "heal",
          "to": "aLow",
          "p": 1
        },
        {
          "k": "shield",
          "to": "aLow",
          "p": 0.55,
          "d": 6
        },
        {
          "k": "sp",
          "to": "aLow",
          "v": 100
        },
        {
          "k": "stun",
          "to": "e1",
          "d": 5.8
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 회복 최대 체력의 23% / 아군 전체 SP 초당 2.9% 회복 8초 / 적 전체 피해 350%",
      "아군 1명 회복 최대 체력의 100% / 아군 1명 보호막 시전자 최대 체력의 55% / 아군 1명 SP +100 / 적 1명 기절 5.8초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 회복 최대 체력의 23% / 아군 전체 SP 초당 2.9% 회복 8초 / 적 전체 피해 350%",
      "아군 1명 회복 최대 체력의 100% / 아군 1명 보호막 시전자 최대 체력의 55% / 아군 1명 SP +100 / 적 1명 기절 5.8초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "말하는대로!",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle42": {
    "id": "apostle42",
    "name": "에피카",
    "title": "활발 · 딜러",
    "temper": "gale",
    "role": "dealer",
    "row": "mid",
    "hp": 80,
    "atk": 13.655,
    "defP": 3.6908333333333334,
    "defM": 3.015833333333333,
    "attackType": "물리",
    "spMax": 450,
    "sp0": 100,
    "spr": 20,
    "ultCd": 54,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%97%90%ED%94%BC%EC%B9%B4.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 42
    },
    "bio": "공통 효과로 근사",
    "join": "에피카 합류!",
    "passive": null,
    "adlib": {
      "name": "극적인 연출",
      "fx": [
        {
          "k": "buff",
          "to": "self",
          "s": "aspd",
          "v": 0.87,
          "d": 10
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "aspd",
          "v": 0.125,
          "d": 10
        }
      ]
    },
    "ult": {
      "name": "교주에게 바칩니다",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 1.26
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "out",
          "v": 0.27,
          "d": 8
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "자신 공격 속도 +87% 10초 / 아군 전체 공격 속도 +12.5% 10초",
      "적 전체 피해 126% / 아군 전체 주는 피해 +27% 8초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "자신 공격 속도 +87% 10초 / 아군 전체 공격 속도 +12.5% 10초",
      "적 전체 피해 126% / 아군 전체 주는 피해 +27% 8초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "교주에게 바칩니다",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle43": {
    "id": "apostle43",
    "name": "벨라",
    "title": "활발 · 탱커",
    "temper": "gale",
    "role": "tank",
    "row": "front",
    "hp": 151,
    "atk": 12.095,
    "defP": 4.635833333333333,
    "defM": 5.445833333333334,
    "attackType": "마법",
    "spMax": 300,
    "sp0": 100,
    "spr": 25,
    "ultCd": 20,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%B2%A8%EB%9D%BC.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 43
    },
    "bio": "공통 효과로 근사",
    "join": "벨라 합류!",
    "passive": null,
    "adlib": {
      "name": "경계선상의 유령",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 6.75
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "atk",
          "v": 0.29,
          "d": 7
        }
      ]
    },
    "ult": {
      "name": "앳된 존재의 증명",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 7.8
        },
        {
          "k": "heal",
          "to": "aAll",
          "p": 0.28
        },
        {
          "k": "heal",
          "to": "self",
          "p": 0.3
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 675% / 아군 전체 공격력 +29% 7초",
      "적 전체 피해 780% / 아군 전체 회복 최대 체력의 28% / 자신 회복 최대 체력의 30%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 675% / 아군 전체 공격력 +29% 7초",
      "적 전체 피해 780% / 아군 전체 회복 최대 체력의 28% / 자신 회복 최대 체력의 30%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "앳된 존재의 증명",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle44": {
    "id": "apostle44",
    "name": "네르(빡침)",
    "title": "활발 · 딜러",
    "temper": "gale",
    "role": "dealer",
    "row": "back",
    "hp": 106,
    "atk": 15.215,
    "defP": 4.095833333333333,
    "defM": 4.095833333333333,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 300,
    "spr": 25,
    "ultCd": 40,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%84%A4%EB%A5%B4(%EB%B9%A1%EC%B9%A8).webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 44
    },
    "bio": "공통 효과로 근사",
    "join": "네르(빡침) 합류!",
    "passive": null,
    "adlib": {
      "name": "성전 선포",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 5.25
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "out",
          "v": 0.25,
          "d": 6
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "guard",
          "v": 0.25,
          "d": 10
        }
      ]
    },
    "ult": {
      "name": "교단의 심판",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 10.5
        },
        {
          "k": "buff",
          "to": "self",
          "s": "aspd",
          "v": 0.3,
          "d": 20
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 525% / 아군 전체 주는 피해 +25% 6초 / 아군 전체 받는 피해 -25% (10초)",
      "적 전체 피해 1050% / 자신 공격 속도 +30% 20초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 525% / 아군 전체 주는 피해 +25% 6초 / 아군 전체 받는 피해 -25% (10초)",
      "적 전체 피해 1050% / 자신 공격 속도 +30% 20초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "교단의 심판",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle45": {
    "id": "apostle45",
    "name": "칸나",
    "title": "활발 · 딜러",
    "temper": "gale",
    "role": "dealer",
    "row": "back",
    "hp": 81,
    "atk": 8.78,
    "defP": 3.1866666666666665,
    "defM": 3.1883333333333335,
    "attackType": "물리",
    "spMax": 510,
    "sp0": 0,
    "spr": 20,
    "ultCd": 45,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%B9%B8%EB%82%98.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 45
    },
    "bio": "공통 효과로 근사",
    "join": "칸나 합류!",
    "passive": null,
    "adlib": {
      "name": "큰 거 한 방",
      "fx": [
        {
          "k": "dmg",
          "to": "e1",
          "m": 9.38
        }
      ]
    },
    "ult": {
      "name": "양자폭탄",
      "fx": [
        {
          "k": "dmg",
          "to": "e1",
          "m": 18.3
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 1명 피해 938%",
      "적 1명 피해 1830%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 1명 피해 938%",
      "적 1명 피해 1830%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "양자폭탄",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle46": {
    "id": "apostle46",
    "name": "슈팡",
    "title": "활발 · 서포터",
    "temper": "gale",
    "role": "support",
    "row": "back",
    "hp": 93,
    "atk": 8.975,
    "defP": 3.015833333333333,
    "defM": 4.095833333333333,
    "attackType": "마법",
    "spMax": 300,
    "sp0": 0,
    "spr": 24,
    "ultCd": 42,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%8A%88%ED%8C%A1.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 46
    },
    "bio": "공통 효과로 근사",
    "join": "슈팡 합류!",
    "passive": null,
    "adlib": {
      "name": "무책임 배달부",
      "fx": [
        {
          "k": "heal",
          "to": "aAll",
          "p": 0.25
        }
      ]
    },
    "ult": {
      "name": "슈팡 배송",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 8.52
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "guard",
          "v": 0.38,
          "d": 10
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "weak",
          "v": 0.2,
          "d": 10
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 회복 최대 체력의 25%",
      "적 전체 피해 852% / 아군 전체 받는 피해 -38% (10초) / 적 전체 공격력 -20% 10초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 회복 최대 체력의 25%",
      "적 전체 피해 852% / 아군 전체 받는 피해 -38% (10초) / 적 전체 공격력 -20% 10초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "슈팡 배송",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle47": {
    "id": "apostle47",
    "name": "코미",
    "title": "우울 · 탱커",
    "temper": "shade",
    "role": "tank",
    "row": "front",
    "hp": 128,
    "atk": 11.975,
    "defP": 4.1258333333333335,
    "defM": 3.720833333333333,
    "attackType": "물리",
    "spMax": 510,
    "sp0": 0,
    "spr": 18,
    "ultCd": 56,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%BD%94%EB%AF%B8.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 47
    },
    "bio": "공통 효과로 근사",
    "join": "코미 합류!",
    "passive": null,
    "adlib": {
      "name": "푹신푹신 타임",
      "fx": [
        {
          "k": "heal",
          "to": "self",
          "p": 0.66
        }
      ]
    },
    "ult": {
      "name": "엘프산 특제 사료",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 10.1
        },
        {
          "k": "heal",
          "to": "self",
          "p": 0.3
        },
        {
          "k": "buff",
          "to": "self",
          "s": "out",
          "v": 0.1,
          "d": 12
        },
        {
          "k": "buff",
          "to": "self",
          "s": "aspd",
          "v": 2.5,
          "d": 12
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "자신 회복 최대 체력의 66%",
      "적 전체 피해 1010% / 자신 회복 최대 체력의 30% / 자신 주는 피해 +10% 12초 / 자신 공격 속도 +250% 12초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "자신 회복 최대 체력의 66%",
      "적 전체 피해 1010% / 자신 회복 최대 체력의 30% / 자신 주는 피해 +10% 12초 / 자신 공격 속도 +250% 12초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "엘프산 특제 사료",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle48": {
    "id": "apostle48",
    "name": "오르",
    "title": "우울 · 서포터",
    "temper": "shade",
    "role": "support",
    "row": "back",
    "hp": 61,
    "atk": 10.535,
    "defP": 3.555833333333333,
    "defM": 3.555833333333333,
    "attackType": "마법",
    "spMax": 400,
    "sp0": 320,
    "spr": 40,
    "ultCd": 34,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%98%A4%EB%A5%B4.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 48
    },
    "bio": "공통 효과로 근사",
    "join": "오르 합류!",
    "passive": null,
    "adlib": {
      "name": "강제 기상 장치",
      "fx": [
        {
          "k": "debuff",
          "to": "e1",
          "s": "weak",
          "v": 0.3,
          "d": 8
        },
        {
          "k": "dmg",
          "to": "e1",
          "m": 8.6
        }
      ]
    },
    "ult": {
      "name": "휴대용 돔 전개기",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 17.28
        },
        {
          "k": "heal",
          "to": "aAll",
          "p": 0.125
        },
        {
          "k": "sp",
          "to": "aAll",
          "v": 6
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 1명 공격력 -30% 8초 / 적 1명 피해 860%",
      "적 전체 피해 1728% / 아군 전체 회복 최대 체력의 12.5% / 아군 전체 SP +6"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 1명 공격력 -30% 8초 / 적 1명 피해 860%",
      "적 전체 피해 1728% / 아군 전체 회복 최대 체력의 12.5% / 아군 전체 SP +6"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "휴대용 돔 전개기",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle49": {
    "id": "apostle49",
    "name": "블랑셰",
    "title": "우울 · 딜러",
    "temper": "shade",
    "role": "dealer",
    "row": "mid",
    "hp": 68,
    "atk": 12.875,
    "defP": 3.4208333333333334,
    "defM": 3.555833333333333,
    "attackType": "마법",
    "spMax": 330,
    "sp0": 0,
    "spr": 30,
    "ultCd": 28,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%B8%94%EB%9E%91%EC%85%B0.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 49
    },
    "bio": "공통 효과로 근사",
    "join": "블랑셰 합류!",
    "passive": null,
    "adlib": {
      "name": "싱크로즈",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 5.18
        }
      ]
    },
    "ult": {
      "name": "파랑새 정원",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 8.63
        },
        {
          "k": "stun",
          "to": "eAll",
          "d": 4
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 518%",
      "적 전체 피해 863% / 적 전체 기절 4초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 518%",
      "적 전체 피해 863% / 적 전체 기절 4초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "파랑새 정원",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle50": {
    "id": "apostle50",
    "name": "시온 더 다크블릿",
    "title": "우울 · 딜러",
    "temper": "shade",
    "role": "dealer",
    "row": "back",
    "hp": 63,
    "atk": 16.755,
    "defP": 3.0625,
    "defM": 3.055,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 160,
    "spr": 30,
    "ultCd": 14,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%8B%9C%EC%98%A8%20%EB%8D%94%20%EB%8B%A4%ED%81%AC%EB%B6%88%EB%A6%BF.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 50
    },
    "bio": "공통 효과로 근사",
    "join": "시온 더 다크블릿 합류!",
    "passive": null,
    "adlib": {
      "name": "마.탄.의.사.수",
      "fx": [
        {
          "k": "dmg",
          "to": "eBack",
          "m": 6.65
        },
        {
          "k": "buff",
          "to": "self",
          "s": "out",
          "v": 0.36,
          "d": 12
        }
      ]
    },
    "ult": {
      "name": "종.말.의.폭.발★",
      "fx": [
        {
          "k": "dmg",
          "to": "eBack",
          "m": 6.1
        },
        {
          "k": "buff",
          "to": "self",
          "s": "atk",
          "v": 0.15,
          "d": 12
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 뒷열 1명 피해 665% / 자신 주는 피해 +36% 12초",
      "적 뒷열 1명 피해 610% / 자신 공격력 +15% 12초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 뒷열 1명 피해 665% / 자신 주는 피해 +36% 12초",
      "적 뒷열 1명 피해 610% / 자신 공격력 +15% 12초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "종.말.의.폭.발★",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle51": {
    "id": "apostle51",
    "name": "모모",
    "title": "활발 · 딜러",
    "temper": "gale",
    "role": "dealer",
    "row": "back",
    "hp": 68,
    "atk": 11.28,
    "defP": 3.4208333333333334,
    "defM": 3.555833333333333,
    "attackType": "마법",
    "spMax": 450,
    "sp0": 225,
    "spr": 26,
    "ultCd": 40,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EB%AA%A8%EB%AA%A8.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 51
    },
    "bio": "공통 효과로 근사",
    "join": "모모 합류!",
    "passive": null,
    "adlib": {
      "name": "두배로 안아준닷",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 3.44
        },
        {
          "k": "bleed",
          "to": "eAll",
          "m": 0.1,
          "d": 2
        }
      ]
    },
    "ult": {
      "name": "초살 람쥐썬더",
      "fx": [
        {
          "k": "dmg",
          "to": "eBack",
          "m": 10
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 344% / 적 전체 감전 10% 2초",
      "적 뒷열 1명 피해 1000%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 344% / 적 전체 감전 10% 2초",
      "적 뒷열 1명 피해 1000%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "초살 람쥐썬더",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle52": {
    "id": "apostle52",
    "name": "폴랑",
    "title": "광기 · 서포터",
    "temper": "ember",
    "role": "support",
    "row": "back",
    "hp": 80,
    "atk": 9.395,
    "defP": 3.6908333333333334,
    "defM": 3.4208333333333334,
    "attackType": "마법",
    "spMax": 420,
    "sp0": 0,
    "spr": 35,
    "ultCd": 17,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%ED%8F%B4%EB%9E%91.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 52
    },
    "bio": "공통 효과로 근사. 공격력 9.395는 유사 후열 마법 서포터 5명의 평균 추정치(실측 미확인). 고학년 피해 유형은 원작에 맞춰 물리로 적용.",
    "join": "폴랑 합류!",
    "passive": null,
    "adlib": {
      "name": "요정 왕국에 경례",
      "fx": [
        {
          "k": "heal",
          "to": "aAll",
          "p": 0.3
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "out",
          "v": 1.25,
          "d": 10
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "guard",
          "v": 0.4,
          "d": 2.5
        }
      ]
    },
    "ult": {
      "name": "로얄 스트레이트",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 8.13,
          "attackType": "물리"
        },
        {
          "k": "heal",
          "to": "aAll",
          "p": 0.15
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 회복 최대 체력의 30% / 아군 전체 주는 피해 +125% 10초 / 아군 전체 받는 피해 -40% (2.5초)",
      "적 전체 피해 813% / 아군 전체 회복 최대 체력의 15%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 회복 최대 체력의 30% / 아군 전체 주는 피해 +125% 10초 / 아군 전체 받는 피해 -40% (2.5초)",
      "적 전체 피해 813% / 아군 전체 회복 최대 체력의 15%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "로얄 스트레이트",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle53": {
    "id": "apostle53",
    "name": "슈로",
    "title": "활발 · 서포터",
    "temper": "gale",
    "role": "support",
    "row": "front",
    "hp": 119,
    "atk": 7.38,
    "defP": 3.6908333333333334,
    "defM": 3.6908333333333334,
    "attackType": "물리",
    "spMax": 375,
    "sp0": 250,
    "spr": 25,
    "ultCd": 20,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%8A%88%EB%A1%9C.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 53
    },
    "bio": "공통 효과로 근사",
    "join": "슈로 합류!",
    "passive": null,
    "adlib": {
      "name": "조율",
      "fx": [
        {
          "k": "buff",
          "to": "aAll",
          "s": "guard",
          "v": 0.43,
          "d": 6
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "out",
          "v": 0.52,
          "d": 6
        }
      ]
    },
    "ult": {
      "name": "종이 한 장 차이",
      "fx": [
        {
          "k": "buff",
          "to": "self",
          "s": "atk",
          "v": 1.1,
          "d": 12
        },
        {
          "k": "dmg",
          "to": "eAll",
          "m": 10.05
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 받는 피해 -43% (6초) / 아군 전체 주는 피해 +52% 6초",
      "자신 공격력 +110% 12초 / 적 전체 피해 1005%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 받는 피해 -43% (6초) / 아군 전체 주는 피해 +52% 6초",
      "자신 공격력 +110% 12초 / 적 전체 피해 1005%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "종이 한 장 차이",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle54": {
    "id": "apostle54",
    "name": "실비아",
    "title": "광기 · 탱커",
    "temper": "ember",
    "role": "tank",
    "row": "front",
    "hp": 157,
    "atk": 9.755,
    "defP": 3.9608333333333334,
    "defM": 5.5808333333333335,
    "attackType": "마법",
    "spMax": 400,
    "sp0": 100,
    "spr": 25,
    "ultCd": 50,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%8B%A4%EB%B9%84%EC%95%84.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 54
    },
    "bio": "공통 효과로 근사",
    "join": "실비아 합류!",
    "passive": null,
    "adlib": {
      "name": "궁극의 유희",
      "fx": [
        {
          "k": "heal",
          "to": "self",
          "p": 0.45
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "vuln",
          "v": 0.74,
          "d": 30
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "aspd",
          "v": 0.5,
          "d": 30
        }
      ]
    },
    "ult": {
      "name": "소녀에게 오시려고요?",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 18.7
        },
        {
          "k": "shield",
          "to": "aAll",
          "p": 0.4,
          "d": 6
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "guard",
          "v": 0.4,
          "d": 6
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "자신 회복 최대 체력의 45% / 적 전체 받는 피해 +74% 30초 / 아군 전체 공격 속도 +50% 30초",
      "적 전체 피해 1870% / 아군 전체 보호막 시전자 최대 체력의 40% / 아군 전체 받는 피해 -40% (6초)"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "자신 회복 최대 체력의 45% / 적 전체 받는 피해 +74% 30초 / 아군 전체 공격 속도 +50% 30초",
      "적 전체 피해 1870% / 아군 전체 보호막 시전자 최대 체력의 40% / 아군 전체 받는 피해 -40% (6초)"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "소녀에게 오시려고요?",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle55": {
    "id": "apostle55",
    "name": "이드(재활)",
    "title": "광기 · 딜러",
    "temper": "ember",
    "role": "dealer",
    "row": "mid",
    "hp": 151,
    "atk": 9.755,
    "defP": 4.770833333333333,
    "defM": 4.635833333333333,
    "attackType": "마법",
    "spMax": 440,
    "sp0": 220,
    "spr": 20,
    "ultCd": 40,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%9D%B4%EB%93%9C(%EC%9E%AC%ED%99%9C).webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 55
    },
    "bio": "공통 효과로 근사",
    "join": "이드(재활) 합류!",
    "passive": null,
    "adlib": {
      "name": "뚜렷한 경계",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 1.5
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "out",
          "v": 0.3,
          "d": 8
        },
        {
          "k": "bleed",
          "to": "eAll",
          "m": 2.8,
          "d": 6
        },
        {
          "k": "heal",
          "to": "aAll",
          "p": 0.04
        }
      ]
    },
    "ult": {
      "name": "이젠 스스로 마주하겠어",
      "fx": [
        {
          "k": "heal",
          "to": "self",
          "p": 0.36
        },
        {
          "k": "buff",
          "to": "self",
          "s": "guard",
          "v": 0.4,
          "d": 6
        },
        {
          "k": "dmg",
          "to": "eAll",
          "m": 8
        },
        {
          "k": "shield",
          "to": "self",
          "p": 0.5,
          "d": 6
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 150% / 아군 전체 주는 피해 +30% 8초 / 적 전체 출혈 280% 6초 / 아군 전체 회복 최대 체력의 4%",
      "자신 회복 최대 체력의 36% / 자신 받는 피해 -40% (6초) / 적 전체 피해 800% / 자신 보호막 시전자 최대 체력의 50%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 150% / 아군 전체 주는 피해 +30% 8초 / 적 전체 출혈 280% 6초 / 아군 전체 회복 최대 체력의 4%",
      "자신 회복 최대 체력의 36% / 자신 받는 피해 -40% (6초) / 적 전체 피해 800% / 자신 보호막 시전자 최대 체력의 50%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "이젠 스스로 마주하겠어",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle56": {
    "id": "apostle56",
    "name": "아네트",
    "title": "광기 · 서포터",
    "temper": "ember",
    "role": "support",
    "row": "mid",
    "hp": 87,
    "atk": 10.535,
    "defP": 3.555833333333333,
    "defM": 3.825833333333333,
    "attackType": "마법",
    "spMax": 400,
    "sp0": 200,
    "spr": 25,
    "ultCd": 40,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%95%84%EB%84%A4%ED%8A%B8.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 56
    },
    "bio": "공통 효과로 근사",
    "join": "아네트 합류!",
    "passive": null,
    "adlib": {
      "name": "MVP 예측",
      "fx": [
        {
          "k": "buff",
          "to": "aTop",
          "s": "aspd",
          "v": 1.25,
          "d": 12
        },
        {
          "k": "buff",
          "to": "aTop",
          "s": "out",
          "v": 1.56,
          "d": 12
        }
      ]
    },
    "ult": {
      "name": "편파 중계",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 36
        },
        {
          "k": "stun",
          "to": "e1",
          "d": 7
        },
        {
          "k": "debuff",
          "to": "e1",
          "s": "weak",
          "v": 0.25,
          "d": 14
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 1명 공격 속도 +125% 12초 / 아군 1명 주는 피해 +156% 12초",
      "적 전체 피해 3600% / 적 1명 기절 7초 / 적 1명 공격력 -25% 14초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 1명 공격 속도 +125% 12초 / 아군 1명 주는 피해 +156% 12초",
      "적 전체 피해 3600% / 적 1명 기절 7초 / 적 1명 공격력 -25% 14초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "편파 중계",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle57": {
    "id": "apostle57",
    "name": "우이(기억)",
    "title": "냉정 · 서포터",
    "temper": "frost",
    "role": "support",
    "row": "back",
    "hp": 112,
    "atk": 7.34,
    "defP": 3.9608333333333334,
    "defM": 3.9608333333333334,
    "attackType": "마법",
    "spMax": 260,
    "sp0": 180,
    "spr": 40,
    "ultCd": 27,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%9A%B0%EC%9D%B4(%EA%B8%B0%EC%96%B5).webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 57
    },
    "bio": "공통 효과로 근사",
    "join": "우이(기억) 합류!",
    "passive": null,
    "adlib": {
      "name": "행복 전파자",
      "fx": [
        {
          "k": "heal",
          "to": "self",
          "p": 0.3
        },
        {
          "k": "heal",
          "to": "aAll",
          "p": 0.15
        }
      ]
    },
    "ult": {
      "name": "이젠 피하지 않아",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 6.84
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "vuln",
          "v": 0.35,
          "d": 5
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "자신 회복 최대 체력의 30% / 아군 전체 회복 최대 체력의 15%",
      "적 전체 피해 684% / 적 전체 받는 피해 +35% 5초"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "자신 회복 최대 체력의 30% / 아군 전체 회복 최대 체력의 15%",
      "적 전체 피해 684% / 적 전체 받는 피해 +35% 5초"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "이젠 피하지 않아",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle58": {
    "id": "apostle58",
    "name": "요미",
    "title": "우울 · 서포터",
    "temper": "shade",
    "role": "support",
    "row": "mid",
    "hp": 106,
    "atk": 14.435,
    "defP": 4.230833333333333,
    "defM": 4.230833333333333,
    "attackType": "마법",
    "spMax": 400,
    "sp0": 250,
    "spr": 25,
    "ultCd": 40,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%9A%94%EB%AF%B8.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 58
    },
    "bio": "공통 효과로 근사",
    "join": "요미 합류!",
    "passive": null,
    "adlib": {
      "name": "달바라기",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 3
        },
        {
          "k": "debuff",
          "to": "eAll",
          "s": "weak",
          "v": 0.4,
          "d": 6
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "guard",
          "v": 0.4,
          "d": 6
        }
      ]
    },
    "ult": {
      "name": "지극정성의 마중",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 3.38
        },
        {
          "k": "sp",
          "to": "eAll",
          "v": -10
        },
        {
          "k": "sp",
          "to": "aAll",
          "v": 10
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 300% / 적 전체 공격력 -40% 6초 / 아군 전체 받는 피해 -40% (6초)",
      "적 전체 피해 338% / 적 전체 SP -10 / 아군 전체 SP +10"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 300% / 적 전체 공격력 -40% 6초 / 아군 전체 받는 피해 -40% (6초)",
      "적 전체 피해 338% / 적 전체 SP -10 / 아군 전체 SP +10"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "지극정성의 마중",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle59": {
    "id": "apostle59",
    "name": "티그(영웅)",
    "title": "광기 · 딜러",
    "temper": "ember",
    "role": "dealer",
    "row": "front",
    "hp": 112,
    "atk": 14.435,
    "defP": 4.5008333333333335,
    "defM": 4.365833333333334,
    "attackType": "물리",
    "spMax": 400,
    "sp0": 0,
    "spr": 25,
    "ultCd": 35,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%ED%8B%B0%EA%B7%B8(%EC%98%81%EC%9B%85).webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 59
    },
    "bio": "공통 효과로 근사",
    "join": "티그(영웅) 합류!",
    "passive": null,
    "adlib": {
      "name": "사슴류 베기",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 22.7
        },
        {
          "k": "heal",
          "to": "self",
          "p": 0.1
        }
      ]
    },
    "ult": {
      "name": "맹호류 결착",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 29.7
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "적 전체 피해 2270% / 자신 회복 최대 체력의 10%",
      "적 전체 피해 2970%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "적 전체 피해 2270% / 자신 회복 최대 체력의 10%",
      "적 전체 피해 2970%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "맹호류 결착",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  },
  "apostle60": {
    "id": "apostle60",
    "name": "죠안",
    "title": "우울 · 서포터",
    "temper": "shade",
    "role": "support",
    "row": "mid",
    "hp": 112,
    "atk": 12.875,
    "defP": 3.9608333333333334,
    "defM": 4.230833333333333,
    "attackType": "물리",
    "spMax": 480,
    "sp0": 340,
    "spr": 40,
    "ultCd": 42,
    "portrait": "https://raw.githubusercontent.com/mediate1082/Trickal-Revive-Skill-Guide-Beta-0.8/main/assets/images/%EC%A3%A0%EC%95%88.webp",
    "lead": false,
    "look": {
      "skin": "#ffe6d5",
      "hair": "#b09bda",
      "style": "bob",
      "bangs": "split",
      "eye": "#6954ac",
      "eyes": "round",
      "outfit": "#5546c9",
      "trim": "#ffd45e",
      "acc": "none",
      "weapon": "wand",
      "ph": 60
    },
    "bio": "공통 효과로 근사",
    "join": "죠안 합류!",
    "passive": null,
    "adlib": {
      "name": "교리를 행하고",
      "fx": [
        {
          "k": "buff",
          "to": "aAll",
          "s": "atk",
          "v": 0.4,
          "d": 10
        },
        {
          "k": "buff",
          "to": "aAll",
          "s": "guard",
          "v": 0.2,
          "d": 10
        },
        {
          "k": "sp",
          "to": "aAll",
          "v": 10
        }
      ]
    },
    "ult": {
      "name": "제가 목도한 것을",
      "fx": [
        {
          "k": "dmg",
          "to": "eAll",
          "m": 7.6
        },
        {
          "k": "shield",
          "to": "aAll",
          "p": 0.29,
          "d": 6
        }
      ]
    },
    "awaken": {
      "desc": "스킬 피해 +100%",
      "ultAdd": []
    },
    "sourceEffects": [
      "아군 전체 공격력 +40% 10초 / 아군 전체 받는 피해 -20% (10초) / 아군 전체 SP +10",
      "적 전체 피해 760% / 아군 전체 보호막 시전자 최대 체력의 29%"
    ],
    "tagline": "",
    "likes": "—",
    "habit": "—",
    "play": [
      "아군 전체 공격력 +40% 10초 / 아군 전체 받는 피해 -20% (10초) / 아군 전체 SP +10",
      "적 전체 피해 760% / 아군 전체 보호막 시전자 최대 체력의 29%"
    ],
    "notes": [],
    "events": [
      {
        "title": "성장 지원",
        "text": [
          "사도 성장 재화를 선택하세요."
        ]
      }
    ],
    "lines": {
      "start": "전투 시작!",
      "ult": "제가 목도한 것을",
      "win": "승리!",
      "grow": [
        "스킬 레벨 상승",
        "5성 성장",
        "어사이드 2단계"
      ]
    },
    "combos": []
  }
};
const LEAD_ACHIEVEMENTS = [
{id:'iris_mark',name:'정령의 연계',text:'아이리스가 받는 피해 증가 상태의 적에게 고학년 스킬 적중 후 승리',reward:8,test:s=>s.ultMarked>0},
{id:'iris_sp',name:'끊임없는 번개',text:'한 전투에서 아이리스의 저학년 스킬 4회 이상 발동 후 승리',reward:8,test:s=>s.adlib>=4},
{id:'iris_awaken',name:'완성된 아이리스',text:'어사이드 2단계 아이리스가 고학년 스킬을 발동한 전투에서 승리',reward:8,test:s=>s.ultAwk>0}
];
const PARTY_NOTES = [
{id:'balanced',name:'균형 잡힌 파티',text:'탱커·딜러·서포터가 모두 있는 파티로 승리',story:'세 역할의 협력',test:x=>x.roles.size===3},
{id:'mono',name:'성격 집중',text:'같은 성격 4명 이상으로 승리',story:'집중 시너지',test:x=>x.synergy.count>=4},
{id:'mixed',name:'다채로운 성격',text:'서로 다른 성격 4종 이상으로 승리',story:'혼합 파티의 가능성',test:x=>x.tempers.size>=4},
{id:'split',name:'이중 시너지',text:'서로 다른 성격 두 종류를 각각 2명 이상 편성해 승리',story:'두 성격의 협력',test:x=>Object.values(x.counts).filter(n=>n>=2).length>=2},
{id:'skills',name:'스킬 연계',text:'사도 2명 이상이 저학년·고학년 스킬을 각각 사용하고 승리',story:'함께 이어가는 스킬',test:x=>x.units.filter(u=>u.st.adlib>0&&u.st.ult>0).length>=2},
{id:'sustain',name:'지속 전투',text:'2명 이상의 사도가 회복 또는 보호막을 제공하고 승리',story:'생존을 돕는 지원',test:x=>x.units.filter(u=>u.st.heal+u.st.shield>0).length>=2},
{id:'damage',name:'공격 분담',text:'3명 이상이 각각 팀 전체 피해의 10% 이상을 기여하고 승리',story:'여러 공격원의 활약',test:x=>x.dmg>0&&x.units.filter(u=>u.st.dmg/x.dmg>=.1).length>=3},
{id:'control',name:'전술 지원',text:'동료 2명 이상이 강화·약화·기절 효과를 실제 적용하고 승리',story:'다양한 전술의 조합',test:x=>x.units.filter(u=>u.id!=='iris'&&u.st.tactical>0).length>=2}
];
const LEADS = ['iris'];
/* ── 적 ── */
const MOB_HP = 300, MOB_ATK = 24;
const MOBS = {
  dust:  { name: '먼지뭉치', row: 'front', hp: 1.0, atk: 1.0, kind: 'dust' },
  bat:   { name: '종이박쥐', row: 'mid', hp: 0.62, atk: 1.05, kind: 'bat' },
  tin:   { name: '양철병정', row: 'front', hp: 1.8, atk: 0.75, kind: 'tin', spr: 8, adlib: { name: '방패 들어!', fx: [{ k: 'shield', to: 'self', p: 0.25, d: 6 }] } },
  ghost: { name: '조명유령', row: 'back', hp: 0.7, atk: 0.8, kind: 'ghost', spr: 7, adlib: { name: '깜빡깜빡', fx: [{ k: 'dmg', to: 'eAll', m: 1.0 }] } },
};
const BOSSES = [
  { name: '삐걱이 무대장치', kind: 'gear', row: 'front', hp: 7, atk: 1.5, ultCd: 11, scale: 1.9, temper: 'frost', quip: '끼익… 끼기긱…!',
    ult: { name: '톱니 폭주', fx: [{ k: 'dmg', to: 'eAll', m: 1.7 }] } },
  { name: '심술쟁이 프롬프터', kind: 'book', row: 'mid', hp: 8, atk: 1.5, ultCd: 11, scale: 1.9, temper: 'gale', quip: '다음 대사는… 안 알려 주지롱!',
    ult: { name: '틀린 대사!', fx: [{ k: 'dmg', to: 'eAll', m: 1.4 }, { k: 'debuff', to: 'eAll', s: 'weak', v: 0.25, d: 5 }] } },
  { name: '가면 수집가', kind: 'mask', row: 'front', hp: 9, atk: 1.6, ultCd: 10, scale: 2.0, temper: 'shade', quip: '네 얼굴, 내 벽에 걸면 딱이겠어.',
    ult: { name: '가면 바꿔치기', fx: [{ k: 'dmg', to: 'eBack', m: 2.2 }, { k: 'stun', to: 'eBack', d: 2 }, { k: 'shield', to: 'self', p: 0.04, d: 6 }] } },
  { name: '막간의 쌍둥이', kind: 'twins', row: 'front', hp: 10, atk: 1.6, ultCd: 10, scale: 2.0, temper: 'sun', quip: '우리가 더 재밌지? / 아니, 내가 더!',
    ult: { name: '엇박자 합창', fx: [{ k: 'dmg', to: 'eAll', m: 1.4 }, { k: 'buff', to: 'aAll', s: 'aspd', v: 0.5, d: 6 }] } },
  { name: '암전 드래곤', kind: 'dragon', row: 'mid', hp: 11, atk: 1.7, ultCd: 10, scale: 2.2, temper: 'ember', quip: '불을 꺼라. 전부.',
    ult: { name: '암전 브레스', fx: [{ k: 'dmg', to: 'eAll', m: 1.8 }, { k: 'bleed', to: 'eAll', m: 0.25, d: 5 }] } },
  { name: '풍문의 대평론가', kind: 'critic', row: 'front', hp: 14, atk: 1.8, ultCd: 9, scale: 2.3, temper: 'frost', enrage: true, quip: '보지 않아도 안다. 별점 반 개!',
    ult: { name: '별점 반 개', fx: [{ k: 'dmg', to: 'eAll', m: 1.7 }, { k: 'debuff', to: 'eAll', s: 'vuln', v: 0.25, d: 6 }] } },
];
const ACTS = [
  { name: '1막 · 연습실', sky: ['#ffd9a8', '#ff9f8a'], floor: '#b8794f', deco: 'room' },
  { name: '2막 · 숲 무대', sky: ['#a8f0d0', '#4fb89a'], floor: '#7a8f4f', deco: 'forest' },
  { name: '3막 · 가면무도회', sky: ['#c8a8ff', '#6b4fc9'], floor: '#7a4f8f', deco: 'ball' },
  { name: '4막 · 눈 내리는 극장', sky: ['#d6ecff', '#7aa8e0'], floor: '#8fa3c9', deco: 'snow' },
  { name: '5막 · 암전', sky: ['#5a3050', '#1c1230'], floor: '#4a2f3f', deco: 'dark' },
  { name: '종막 · 커튼콜', sky: ['#ffe9a8', '#ff8f6b'], floor: '#a8553d', deco: 'gala' },
];
// 막별 적 배율 (밸런스 시뮬레이션으로 맞춘 값)
const TUNE = {
  mobHp: [1.0, 2.2, 3.4, 4.8, 6.2, 7.6],
  mobAtk: [1.1, 2.1, 3.1, 4.2, 5.2, 6.2],
  bossHp: [1.2, 2.6, 3.3, 6.3, 8.3, 11],
  bossAtk: [1.0, 1.7, 2.4, 3.2, 3.6, 4.3],
  waves: [[2, 2], [2, 3], [3, 3], [3, 4], [4, 4], [4, 5]],
  star: [1, 1.2, 1.45],
  elite: 1.2,
};
const REWARD = {battle:()=>6,elite:()=>6,boss:(a,star)=>[10,14,18][star],gift:()=>10,note:0};
const JOIN_STAGE = [0, 0, 0, 0, 0];

const PORT_MAPS = [{"name":"알현실","url":"https://assets.st-note.com/img/1770911348-6OsXekSGd7pRgELJc9iFVAzQ.png?width=1200"},{"name":"세계수 교단 본부","url":"https://assets.st-note.com/img/1770716667-yOZKLW6aVGFiocTAbzC3Rtl7.png?width=1200"},{"name":"교주 방","url":"https://assets.st-note.com/img/1770897579-78J0aGMXEnxLuFr1PIAlHDR5.png?width=1200"},{"name":"중정","url":"https://assets.st-note.com/img/1770813082-DSnvArlebgwzBU03oM7NY1JZ.png?width=1200"},{"name":"교단 지하","url":"https://assets.st-note.com/img/1770812901-2Lo1ixFbOe4nhw679SmDQ5uv.png?width=1200"},{"name":"세계수의 방","url":"https://assets.st-note.com/img/1770842806-K9Wrp1YjDoNM8q3Tgt5z2ZH7.png?width=1200"}];
ACTS.forEach((a,i)=>a.name=`${i+1}구간 · ${PORT_MAPS[i].name}`);
