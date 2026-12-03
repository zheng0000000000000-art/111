'use strict';
/* ───────── 데이터: 기질 · 성장 · 단원 · 적 · 이벤트 ─────────
   단원 한 명 = 객체 하나. 스킬은 공통 효과(fx) 조합으로만 적는다. */

const TEMPERS = {
  sun:   { name: '햇살', color: '#ffb52e' },
  frost: { name: '서리', color: '#5cc8ff' },
  ember: { name: '불씨', color: '#ff6a4d' },
  gale:  { name: '바람', color: '#3fd49a' },
  shade: { name: '그늘', color: '#a184ff' },
  prism: { name: '무지개', color: '#ff8ad1' },
};
const TEMPER_KEYS = ['sun', 'frost', 'ember', 'gale', 'shade'];
// 불씨 → 햇살 → 서리 → 불씨, 바람 ↔ 그늘
const BEATS = { ember: 'sun', sun: 'frost', frost: 'ember', gale: 'shade', shade: 'gale' };
const AFF_GOOD = 1.3, AFF_BAD = 0.85;

const STAGES = [
  { name: '★3 견습',     short: '★3',   stat: 1,   skill: 0,   cost: 12, note: '갓 합류한 모습' },
  { name: '대본 숙지',   short: '숙지', stat: 1,   skill: 0.4, cost: 20, note: '스킬 피해 +40%' },
  { name: '★5 주역',     short: '★5',   stat: 1.3, skill: 0.4, cost: 32, note: '체력·공격력 ×1.3' },
  { name: '앙코르 각성', short: '각성', stat: 1.3, skill: 1.0, cost: null, note: '스킬 피해 +100% · 각성 효과 해금' },
];
const SYNERGY = [[6, 0.7], [4, 0.4], [2, 0.2]];
const ROLE = { dealer: '딜러', tank: '탱커', support: '서포터' };
const ROWN = { front: '전열', mid: '중열', back: '후열' };

const CHARS = {
  /* ── 주연(픽업) 3명 ── */
  lumi: {
    name: '루미', title: '조명실의 견습 마법사', temper: 'sun', role: 'dealer', row: 'back',
    hp: 760, atk: 74, spr: 5, ultCd: 26, lead: true,
    look: { skin: '#ffe6d5', hair: '#ffd45e', style: 'twin', bangs: 'split', eye: '#ff7a59', eyes: 'round', outfit: '#5546c9', trim: '#ffd45e', acc: 'witch', accColor: '#3b2d9c', weapon: 'lantern' },
    tagline: '“어두운 데 서 있지 마. 내가 비춰 줄게!”',
    bio: '극단 조명실에서 먹고 자는 견습 마법사. 무대 위 누구든 가장 예쁘게 비추는 게 꿈인데, 정작 본인은 조명을 받으면 얼어붙는다.',
    likes: '갓 닦은 전구, 암전 직전의 3초', habit: '긴장하면 등불을 껐다 켰다 한다',
    play: ['기본 공격이 가끔 <b>조명</b>을 걸어 적이 받는 피해를 늘려요.', '<b>핀 조명</b>으로 한 명을 깊게 표시한 뒤 <b>풀 라이트 업!</b>으로 전체를 터뜨려요.', 'SP를 채워 주는 동료나 공격 속도를 올려 주는 동료와 만나면 표정이 달라져요.'],
    passive: { name: '스포트라이트', on: 'atk', chance: 0.25, fx: [{ k: 'dmg', to: 'e1', m: 0.8 }, { k: 'debuff', to: 'e1', s: 'vuln', v: 0.12, d: 4 }] },
    adlib: { name: '핀 조명', fx: [{ k: 'dmg', to: 'e1', m: 4.2 }, { k: 'debuff', to: 'e1', s: 'vuln', v: 0.3, d: 8 }] },
    ult: { name: '풀 라이트 업!', fx: [{ k: 'buff', to: 'self', s: 'spr', v: 8, d: 10 }, { k: 'dmg', to: 'eAll', m: 2.6 }, { k: 'dmg', to: 'eAll', m: 2.2 }] },
    awaken: { name: '앙코르 조명', desc: '조명에 걸린 적에게 하이라이트 피해 +50%, 아군 전체 공격력 +20% 8초', ultMod: { vsMarked: 0.5 }, ultAdd: [{ k: 'buff', to: 'aAll', s: 'atk', v: 0.2, d: 8 }] },
    combos: [
      { name: 'SP 공급 조합', ids: ['ribbon', 'kero', 'ciel'], why: 'SP를 채워 줘서 핀 조명을 훨씬 자주 써요' },
      { name: '공격 속도 조합', ids: ['carol', 'grem', 'bark'], why: '공격이 빨라져 스포트라이트가 자주 터져요' },
    ],
    notes: [
      { id: 'a', text: '조명이 걸린 적에게 하이라이트 맞히기', test: s => s.ultMarked > 0, story: '“봤어? 방금 그거, 조명이 먼저 닿았으니까 더 환하게 터진 거야. …우연 아니거든!”' },
      { id: 'b', text: '한 전투에서 핀 조명 4번 쓰기', test: s => s.adlib >= 4, story: '“SP가 이렇게 빨리 차는 건 처음이야. 손이 바빠서 떨 시간도 없네.”' },
      { id: 'c', text: '각성한 루미로 하이라이트 쓰기', test: s => s.ultAwk > 0, story: '“이번엔 나도 빛 안에 서 있었어. 생각보다… 따뜻하더라.”' },
    ],
    join: '저, 저도 같이 가도 돼? 조명은 내가 들게!', lines: { start: '조, 조명 체크 끝! 리허설 시작할게, 단장!', ult: '전부 다— 환하게!', win: '무대 밝기, 합격!', grow: ['대본에 형광펜 다 칠했어!', '주역이라니… 등불이 떨려.', '이제 내가 서 있는 곳이 무대 한가운데야.'] },
    events: [
      { title: '꺼진 전구 하나', text: ['객석 끝자리 전구 하나가 나가 있다.', '루미: “저 자리에 앉은 사람은 무대가 반쯤 어두울 텐데… 단장, 잠깐만 기다려 줄래?”', '사다리 위에서 루미가 전구를 갈아 끼운다. 손이 익숙하다.'] },
      { title: '암전 3초', text: ['루미: “암전 직전 3초가 제일 좋아. 다들 숨을 참고 있잖아.”', '“그 3초 뒤에 누굴 비출지 내가 정하는 거야. 책임이 무겁지. 그래서 좋아.”'] },
      { title: '빛을 받는 연습', text: ['빈 무대. 루미가 혼자 조명 아래 서 보고는 곧장 뛰어나온다.', '루미: “못 하겠어! 눈이 부셔서가 아니라… 다들 날 볼 거잖아.”', '“단장이 객석에 앉아 있으면… 한 번 더 해 볼게.”'] },
      { title: '오래된 큐시트', text: ['조명실 서랍에서 낡은 큐시트가 나온다. 구석마다 작은 별표.', '루미: “선배 조명 감독님 거야. 별표는 ‘여기서 배우를 믿어라’는 뜻이래.”', '“내 큐시트엔 단장 자리에도 별표를 쳐 뒀어.”'] },
    ],
  },
  moka: {
    name: '모카', title: '무너지지 않는 대도구 반장', temper: 'shade', role: 'tank', row: 'front',
    hp: 1560, atk: 46, spr: 5, ultCd: 30, lead: true,
    look: { skin: '#f6d2b8', hair: '#6b4a3a', style: 'pony', bangs: 'side', eye: '#3fb8a0', eyes: 'sleepy', outfit: '#c8553d', trim: '#ffe08a', acc: 'goggles', accColor: '#7ad7ff', weapon: 'hammer' },
    tagline: '“…세트는 내가 받칠게. 넌 연기나 해.”',
    bio: '무대 세트를 혼자 세우고 혼자 받치는 대도구 반장. 말수가 적고 늘 졸려 보이지만, 공연 중에 세트가 흔들린 적은 한 번도 없다.',
    likes: '수평이 맞는 바닥, 낮잠', habit: '아무 데나 망치를 베고 잔다',
    play: ['맞을 때마다 가끔 <b>보호막</b>이 생겨서 좀처럼 쓰러지지 않아요.', '<b>세트 전환!</b>으로 보호막을 두르고, 보호막이 있을 때 <b>무대 붕괴</b>를 쓰면 훨씬 아파요.', '보호막을 얹어 주는 동료, 그 뒤에서 마음껏 때리는 딜러와 잘 맞아요.'],
    passive: { name: '버팀목', on: 'hit', chance: 0.2, fx: [{ k: 'shield', to: 'self', p: 0.06, d: 6 }] },
    adlib: { name: '세트 전환!', fx: [{ k: 'shield', to: 'self', p: 0.25, d: 8 }, { k: 'dmg', to: 'eAll', m: 1.8 }, { k: 'debuff', to: 'eAll', s: 'weak', v: 0.15, d: 5 }] },
    ult: { name: '무대 붕괴', fx: [{ k: 'dmg', to: 'eAll', m: 5.2, ifShield: 0.6 }, { k: 'stun', to: 'eAll', d: 2 }] },
    awaken: { name: '안전 제일', desc: '하이라이트를 쓸 때 아군 전체에게 보호막(모카 최대 체력의 15%) 8초, 받는 피해 -20% 8초', ultAdd: [{ k: 'shield', to: 'aAll', p: 0.15, d: 8 }, { k: 'buff', to: 'aAll', s: 'guard', v: 0.2, d: 8 }] },
    combos: [
      { name: '철벽 조합', ids: ['popo', 'aria', 'kero'], why: '보호막과 회복이 겹쳐 모카가 끝까지 서 있어요' },
      { name: '뒷심 조합', ids: ['sol', 'jin', 'nunu'], why: '모카가 버티는 동안 뒤에서 큰 피해를 넣어요' },
    ],
    notes: [
      { id: 'a', text: '보호막을 두른 채 하이라이트 쓰기', test: s => s.ultShield > 0, story: '“…보호막 있을 때 내려치면 반동이 덜해. 그래서 더 세게 칠 수 있어. 그뿐이야.”' },
      { id: 'b', text: '한 전투에서 파티가 받은 피해의 절반 이상 받아 내기', test: s => s.takenShare >= 0.5 && s.party >= 3, story: '“다들 멀쩡하지? …그럼 됐어. 난 좀 잘게.”' },
      { id: 'c', text: '각성한 모카로 하이라이트 쓰기', test: s => s.ultAwk > 0, story: '“세트만 받치는 줄 알았는데, 너희도 받칠 수 있더라. …나쁘지 않네.”' },
    ],
    join: '…세트 옮길 일 있으면 불러.', lines: { start: '…세트 점검 끝. 가자, 단장.', ult: '전부, 엎는다.', win: '수평 맞음. 이상 무.', grow: ['…대본? 읽었어. 진짜야.', '주역이라. 잠은 줄겠네.', '이제 뭐가 쓰러져도 내가 받쳐.'] },
    events: [
      { title: '삐걱이는 계단', text: ['무대 뒤 계단 세 번째 칸이 삐걱인다.', '모카가 말없이 못 두 개를 박고, 직접 세 번 밟아 본다.', '모카: “…이제 누가 뛰어 내려와도 돼.”'] },
      { title: '망치 베개', text: ['모카가 망치를 베고 자고 있다. 깨우려 하자 눈만 뜬다.', '모카: “자는 거 아니야. 바닥 소리 듣는 거야. 세트가 틀어지면 소리가 달라지거든.”', '…그러고는 다시 잔다.'] },
      { title: '아무도 모르는 일', text: ['모카: “관객은 세트가 안 무너진 걸 기억 못 해. 당연하니까.”', '“…괜찮아. 당연한 걸 만드는 게 내 일이니까.”', '“근데 단장은 기억해 줘도 돼.”'] },
      { title: '첫 커튼콜', text: ['모카: “나보고 커튼콜에 나오래. 대도구가 인사를 왜 해.”', '“…인사 연습? 싫은데. …한 번만이야.”', '꾸벅. 생각보다 깊은 인사였다.'] },
    ],
  },
  ciel: {
    name: '시엘', title: '막이 오르면 달라지는 가수', temper: 'frost', role: 'support', row: 'mid',
    hp: 900, atk: 50, spr: 6, ultCd: 30, lead: true,
    look: { skin: '#fdeadf', hair: '#bfe6ff', style: 'long', bangs: 'straight', eye: '#7a6cff', eyes: 'sharp', outfit: '#f4f1ff', trim: '#7a6cff', acc: 'halo', accColor: '#ffd45e', weapon: 'mic' },
    tagline: '“한 소절만 더. 다 같이, 앙코르.”',
    bio: '평소엔 차갑고 깐깐한 음악 감독. 그런데 막이 오르면 누구보다 먼저 박자를 타고, 동료의 목소리를 제일 크게 만들어 준다.',
    likes: '정확한 박자, 남이 부르는 자기 노래', habit: '화나면 계이름으로 잔소리한다',
    play: ['혼자서는 약해요. 대신 <b>동료 전원을 한 단계 위로</b> 끌어올려요.', '<b>돌림노래</b>로 공격 속도를 올리고, <b>앙코르!</b>로 모두의 SP와 피해를 한꺼번에 채워요.', '하이라이트가 강한 동료가 많을수록, 평타가 빠른 동료가 많을수록 값어치가 커져요.'],
    passive: { name: '화음', on: 'atk', chance: 0.3, fx: [{ k: 'heal', to: 'aLow', p: 0.1 }] },
    adlib: { name: '돌림노래', fx: [{ k: 'buff', to: 'aAll', s: 'aspd', v: 0.3, d: 8 }, { k: 'heal', to: 'aAll', p: 0.12 }] },
    ult: { name: '앙코르!', fx: [{ k: 'sp', to: 'aAll', v: 60 }, { k: 'buff', to: 'aAll', s: 'out', v: 0.4, d: 10 }, { k: 'dmg', to: 'eAll', m: 2.0 }] },
    awaken: { name: '커튼콜 메들리', desc: '하이라이트를 쓸 때 다른 아군의 하이라이트 대기시간 6초 감소', ultAdd: [{ k: 'cdr', to: 'aOthers', v: 6 }] },
    combos: [
      { name: '하이라이트 연타 조합', ids: ['jin', 'sol', 'nunu'], why: '앙코르로 큰 스킬을 더 자주, 더 세게 써요' },
      { name: '평타 폭풍 조합', ids: ['tan', 'bark', 'aurora'], why: '돌림노래의 공격 속도가 평타 딜러에게 그대로 얹혀요' },
    ],
    notes: [
      { id: 'a', text: '동료 3명 이상과 함께 앙코르! 쓰기', test: s => s.ultParty >= 4, story: '“방금 들었어? 넷이 한 박자였어. …칭찬이야. 드물게 하는.”' },
      { id: 'b', text: '한 전투에서 화음 5번 울리기', test: s => s.proc >= 5, story: '“내 목소리는 작아도 돼. 네 목소리 밑에 깔려 있으면 그걸로 충분해.”' },
      { id: 'c', text: '각성한 시엘로 하이라이트 쓰기', test: s => s.ultAwk > 0, story: '“앙코르는 관객이 외치는 거야. 근데 오늘은… 내가 먼저 외치고 싶었어.”' },
    ],
    join: '박자는 내가 맞출게. 따라오기나 해.', lines: { start: '박자 틀리면 처음부터야. 시작해, 단장.', ult: '다 같이— 앙코르!', win: '음정, 박자, 합격.', grow: ['악보는 진작 외웠어. 당연하잖아.', '주역… 뭐, 실력대로 된 거지.', '오늘은 박자 틀려도 봐줄게. 오늘만.'] },
    events: [
      { title: '계이름 잔소리', text: ['시엘: “도, 레, 미— 거기! 미가 낮잖아. 솔직히 솔까지 틀렸어.”', '혼나던 단원이 웃음을 터뜨리자 시엘의 귀가 빨개진다.', '시엘: “…웃기려고 한 거 아니거든.”'] },
      { title: '남이 부르는 내 노래', text: ['복도에서 누군가 시엘의 곡을 흥얼거린다. 음정은 엉망이다.', '시엘은 고쳐 주지 않고, 문 뒤에서 끝까지 듣는다.', '시엘: “…틀려도 좋더라. 내 노래가 걔 거가 된 거니까.”'] },
      { title: '메트로놈', text: ['시엘의 책상엔 멈춘 메트로놈이 있다.', '시엘: “혼자 연습할 땐 저게 필요했어. 지금은… 너희 발소리가 박자야.”', '“그러니까 지각하지 마. 박자 흐트러져.”'] },
      { title: '마이크를 넘기는 사람', text: ['시엘: “가수가 제일 빛나는 순간이 언젠지 알아?”', '“마이크를 객석으로 넘길 때야. 다들 따라 부르면… 그게 내 최고음이야.”'] },
    ],
  },

  /* ── 동료 16명 ── */
  popo: {
    name: '포포', title: '인형 탈 담당', temper: 'sun', role: 'tank', row: 'front', hp: 1500, atk: 40, spr: 5, ultCd: 30,
    look: { skin: '#ffe2cc', hair: '#ff9f6b', style: 'bob', bangs: 'straight', eye: '#6b4a3a', eyes: 'happy', outfit: '#ffd45e', trim: '#ff7a59', acc: 'bunny', weapon: 'shield' },
    bio: '탈을 쓰면 용감해지는 겁쟁이. 탈 안에서 다 듣고 있다.', join: '탈 쓰고 가도 되죠?!',
    adlib: { name: '다 같이 숨어!', fx: [{ k: 'shield', to: 'aAll', p: 0.18, d: 8 }] },
    ult: { name: '탈 박치기', fx: [{ k: 'dmg', to: 'eAll', m: 2.4 }, { k: 'debuff', to: 'eAll', s: 'weak', v: 0.15, d: 6 }] },
    awaken: { desc: '하이라이트를 쓸 때 자신 받는 피해 -30% 8초', ultAdd: [{ k: 'buff', to: 'self', s: 'guard', v: 0.3, d: 8 }] },
  },
  ribbon: {
    name: '리본', title: '의상실 막내', temper: 'sun', role: 'support', row: 'back', hp: 860, atk: 48, spr: 4, ultCd: 30,
    look: { skin: '#ffe9dc', hair: '#ff9ec4', style: 'bun', bangs: 'straight', eye: '#c94f8a', eyes: 'round', outfit: '#fff1f6', trim: '#ff5d8f', acc: 'ribbon', accColor: '#ff5d8f', weapon: 'wand' },
    bio: '바늘보다 수다가 빠르다. 응원이 곧 SP.', join: '치수 재 드릴게요, 응원도요!',
    adlib: { name: '실밥 정리', fx: [{ k: 'dmg', to: 'e1', m: 2.0 }, { k: 'debuff', to: 'e1', s: 'weak', v: 0.25, d: 6 }] },
    ult: { name: '의상 체인지!', fx: [{ k: 'buff', to: 'aAll', s: 'spr', v: 9, d: 9 }, { k: 'debuff', to: 'e1', s: 'vuln', v: 0.3, d: 10 }] },
    awaken: { desc: '하이라이트를 쓸 때 아군 전체 SP +25', ultAdd: [{ k: 'sp', to: 'aAll', v: 25 }] },
  },
  nunu: {
    name: '누누', title: '꽃가루 대포수', temper: 'sun', role: 'dealer', row: 'mid', hp: 780, atk: 70, spr: 5, ultCd: 26,
    look: { skin: '#f8dcc4', hair: '#8fd66b', style: 'short', bangs: 'side', eye: '#ffb52e', eyes: 'round', outfit: '#3d8f5a', trim: '#ffe08a', acc: 'leaf', weapon: 'megaphone' },
    bio: '피날레 꽃가루를 한 번도 제때 쏜 적이 없다.', join: '발사 신호만 주세요! …지금인가?',
    adlib: { name: '꽃가루 오발', fx: [{ k: 'dmg', to: 'eAll', m: 1.9 }, { k: 'bleed', to: 'eAll', m: 0.2, d: 5 }] },
    ult: { name: '피날레 대포', fx: [{ k: 'dmg', to: 'eLow', m: 7.5 }] },
    awaken: { desc: '하이라이트가 적 전체에게도 피해 250%', ultAdd: [{ k: 'dmg', to: 'eAll', m: 2.5 }] },
  },
  belka: {
    name: '벨카', title: '검술 지도', temper: 'frost', role: 'tank', row: 'front', hp: 1480, atk: 44, spr: 5, ultCd: 32,
    look: { skin: '#f3d9c9', hair: '#dfe6f5', style: 'short', bangs: 'side', eye: '#4a7bd6', eyes: 'sharp', outfit: '#2f4a8a', trim: '#cfe0ff', acc: 'none', weapon: 'sword' },
    bio: '무대 검술은 안 다치는 게 실력이라고 믿는다.', join: '합을 맞추지. 다치지 않게.',
    adlib: { name: '받아 흘리기', fx: [{ k: 'dmg', to: 'e1', m: 2.2 }, { k: 'shield', to: 'self', p: 0.3, d: 8 }] },
    ult: { name: '일도양단(안전)', fx: [{ k: 'dmg', to: 'eAll', m: 2.8 }, { k: 'stun', to: 'eAll', d: 1.5 }] },
    awaken: { desc: '하이라이트 기절 시간 +1.5초', ultAdd: [{ k: 'stun', to: 'eAll', d: 3 }] },
  },
  aria: {
    name: '아리아', title: '분장실의 약손', temper: 'frost', role: 'support', row: 'back', hp: 880, atk: 46, spr: 6, ultCd: 28,
    look: { skin: '#fdebe0', hair: '#8fb8ff', style: 'braid', bangs: 'split', eye: '#3f8fd6', eyes: 'sleepy', outfit: '#eaf4ff', trim: '#5cc8ff', acc: 'flower', accColor: '#ffffff', weapon: 'brush' },
    bio: '분장 붓 하나로 멍도 눈물 자국도 지운다.', join: '자, 얼굴 내밀어요. 금방 끝나요.',
    adlib: { name: '톡톡 파우더', fx: [{ k: 'heal', to: 'aAll', p: 0.16 }] },
    ult: { name: '무대 화장', fx: [{ k: 'dmg', to: 'eAll', m: 3.0 }, { k: 'debuff', to: 'eAll', s: 'vuln', v: 0.25, d: 6 }] },
    awaken: { desc: '하이라이트를 쓸 때 아군 전체 회복 20%', ultAdd: [{ k: 'heal', to: 'aAll', p: 0.2 }] },
  },
  jin: {
    name: '진', title: '음향 엔지니어', temper: 'frost', role: 'dealer', row: 'mid', hp: 800, atk: 68, spr: 5, ultCd: 30,
    look: { skin: '#f0d2bd', hair: '#3d4a6b', style: 'spiky', bangs: 'side', eye: '#5cf2e0', eyes: 'sleepy', outfit: '#232a45', trim: '#5cf2e0', acc: 'headphones', accColor: '#5cf2e0', weapon: 'book' },
    bio: '하울링조차 무기로 쓴다. 볼륨은 늘 11.', join: '…마이크 체크. 하나, 둘.',
    adlib: { name: '하울링', fx: [{ k: 'dmg', to: 'eAll', m: 2.0 }, { k: 'debuff', to: 'eAll', s: 'vuln', v: 0.15, d: 4 }] },
    ult: { name: '볼륨 11', fx: [{ k: 'dmg', to: 'eAll', m: 5.0 }] },
    awaken: { desc: '하이라이트가 적 전체를 1.5초 기절', ultAdd: [{ k: 'stun', to: 'eAll', d: 1.5 }] },
  },
  tan: {
    name: '탄', title: '불 쇼 곡예사', temper: 'ember', role: 'dealer', row: 'front', hp: 1040, atk: 62, spr: 5, ultCd: 22, as: 1.05,
    look: { skin: '#eec3a2', hair: '#ff5a3d', style: 'spiky', bangs: 'split', eye: '#ffd45e', eyes: 'sharp', outfit: '#3a2238', trim: '#ff9f3d', acc: 'horns', weapon: 'daggers' },
    bio: '불붙은 건 일단 돌리고 본다. 눈썹이 자주 없다.', join: '불 좀 붙여도 돼? 허락 구하는 척만 했어!',
    adlib: { name: '불꽃 저글링', fx: [{ k: 'dmg', to: 'eAll', m: 2.2 }, { k: 'heal', to: 'self', p: 0.08 }] },
    ult: { name: '앵콜 불쇼', fx: [{ k: 'buff', to: 'self', s: 'atk', v: 0.5, d: 8 }, { k: 'buff', to: 'self', s: 'aspd', v: 0.5, d: 8 }] },
    awaken: { desc: '하이라이트 동안 받는 피해 -30%, 적 전체 피해 300%', ultAdd: [{ k: 'buff', to: 'self', s: 'guard', v: 0.3, d: 8 }, { k: 'dmg', to: 'eAll', m: 3.0 }] },
  },
  carol: {
    name: '캐롤', title: '열혈 무대 감독', temper: 'ember', role: 'support', row: 'mid', hp: 880, atk: 50, spr: 6, ultCd: 30,
    look: { skin: '#ffe0cc', hair: '#c9403d', style: 'pony', bangs: 'straight', eye: '#ff9f3d', eyes: 'sharp', outfit: '#fff3e0', trim: '#c9403d', acc: 'cap', accColor: '#c9403d', weapon: 'flag' },
    bio: '오늘의 주인공을 한 명 찍어 미친 듯이 밀어준다.', join: '오늘의 MVP는 내가 정한다! 큐!',
    adlib: { name: 'MVP 지목', fx: [{ k: 'buff', to: 'aTop', s: 'aspd', v: 0.8, d: 8 }, { k: 'buff', to: 'aTop', s: 'out', v: 0.5, d: 8 }] },
    ult: { name: '레디— 액션!', fx: [{ k: 'dmg', to: 'eAll', m: 4.2 }, { k: 'stun', to: 'e1', d: 3 }] },
    awaken: { desc: '하이라이트를 쓸 때 아군 전체 공격 속도 +30% 8초', ultAdd: [{ k: 'buff', to: 'aAll', s: 'aspd', v: 0.3, d: 8 }] },
  },
  grem: {
    name: '그렘', title: '기계 장치 담당', temper: 'ember', role: 'tank', row: 'front', hp: 1520, atk: 42, spr: 5, ultCd: 32,
    look: { skin: '#e8c4a8', hair: '#8a5a3a', style: 'bun', bangs: 'side', eye: '#ff6a4d', eyes: 'round', outfit: '#7a4a2a', trim: '#ffc83d', acc: 'goggles', accColor: '#ffc83d', weapon: 'hammer' },
    bio: '톱니만 보면 돌려 봐야 직성이 풀린다.', join: '태엽 감았어! 어디부터 돌릴까?',
    adlib: { name: '강철 커튼', fx: [{ k: 'shield', to: 'self', p: 0.45, d: 8 }] },
    ult: { name: '태엽 풀가동', fx: [{ k: 'dmg', to: 'eAll', m: 3.6 }, { k: 'buff', to: 'aAll', s: 'aspd', v: 0.35, d: 8 }] },
    awaken: { desc: '하이라이트의 공격 속도 증가 +25%', ultAdd: [{ k: 'buff', to: 'aAll', s: 'aspd', v: 0.25, d: 8, key: 'x' }] },
  },
  tori: {
    name: '토리', title: '와이어 액션 배우', temper: 'gale', role: 'dealer', row: 'mid', hp: 760, atk: 70, spr: 5, ultCd: 26,
    look: { skin: '#ffe2cc', hair: '#5ad6b0', style: 'pony', bangs: 'split', eye: '#ff7ab0', eyes: 'happy', outfit: '#1f6b5a', trim: '#d6fff2', acc: 'catears', weapon: 'daggers' },
    bio: '등장은 늘 천장에서. 착지는 가끔 실패.', join: '위에서 실례! …아야.',
    adlib: { name: '공중제비', fx: [{ k: 'dmg', to: 'eBack', m: 3.2 }, { k: 'bleed', to: 'eBack', m: 0.3, d: 5 }] },
    ult: { name: '와이어 급강하', fx: [{ k: 'dmg', to: 'eBack', m: 8.0 }, { k: 'shield', to: 'self', p: 0.2, d: 6 }] },
    awaken: { desc: '하이라이트가 맨 뒤의 적을 2.5초 기절', ultAdd: [{ k: 'stun', to: 'eBack', d: 2.5 }] },
  },
  kero: {
    name: '케로', title: '간식차 사장', temper: 'gale', role: 'support', row: 'mid', hp: 900, atk: 46, spr: 6, ultCd: 28,
    look: { skin: '#ffe6d5', hair: '#7ac74f', style: 'bob', bangs: 'side', eye: '#2f7a3a', eyes: 'happy', outfit: '#fff8d6', trim: '#7ac74f', acc: 'beret', accColor: '#2f7a3a', weapon: 'lute' },
    bio: '배고픈 단원을 3초 안에 알아본다. 외상은 안 받는다.', join: '든든하게 먹고 가요! 계산은 단장님이.',
    adlib: { name: '쉬는 시간 간식', fx: [{ k: 'heal', to: 'aAll', p: 0.12 }, { k: 'sp', to: 'aAll', v: 15 }] },
    ult: { name: '특제 도시락', fx: [{ k: 'heal', to: 'aLow', p: 0.6 }, { k: 'shield', to: 'aLow', p: 0.3, d: 8 }, { k: 'sp', to: 'aAll', v: 35 }] },
    awaken: { desc: '하이라이트의 SP 회복이 아군 전체 +30 추가', ultAdd: [{ k: 'sp', to: 'aAll', v: 30 }] },
  },
  duri: {
    name: '두리', title: '북 치는 문지기', temper: 'gale', role: 'tank', row: 'front', hp: 1460, atk: 46, spr: 5, ultCd: 28,
    look: { skin: '#f2cdb0', hair: '#f2f2f2', style: 'twin', bangs: 'straight', eye: '#3fd49a', eyes: 'round', outfit: '#2a8a6a', trim: '#ffe08a', acc: 'tophat', accColor: '#1c5a46', weapon: 'shield' },
    bio: '입장권 없는 손님은 북소리로 돌려보낸다.', join: '표 검사합니다! 둥! 둥!',
    adlib: { name: '입장 금지', fx: [{ k: 'debuff', to: 'eAll', s: 'weak', v: 0.2, d: 5 }, { k: 'heal', to: 'self', p: 0.15 }] },
    ult: { name: '둥둥 대북', fx: [{ k: 'dmg', to: 'eAll', m: 2.6 }, { k: 'stun', to: 'eBack', d: 2.5 }] },
    awaken: { desc: '하이라이트를 쓸 때 아군 전체 보호막 15% 8초', ultAdd: [{ k: 'shield', to: 'aAll', p: 0.15, d: 8 }] },
  },
  sol: {
    name: '솔', title: '객석 3층의 저격수', temper: 'shade', role: 'dealer', row: 'back', hp: 720, atk: 78, spr: 5, ultCd: 24,
    look: { skin: '#eed6c8', hair: '#3a2f5a', style: 'long', bangs: 'side', eye: '#ff5d7d', eyes: 'sleepy', outfit: '#2a2147', trim: '#a184ff', acc: 'beret', accColor: '#5a3fb0', weapon: 'bow' },
    bio: '소품 화살을 3층에서 사과에 꽂는다. 사람 많은 곳은 질색.', join: '…멀리서 할게요. 가까이 오지 마세요.',
    adlib: { name: '3층에서', fx: [{ k: 'dmg', to: 'eBack', m: 3.8 }, { k: 'buff', to: 'self', s: 'out', v: 0.2, d: 10 }] },
    ult: { name: '사과 꿰뚫기', fx: [{ k: 'dmg', to: 'e1', m: 9.5 }] },
    awaken: { desc: '하이라이트 대상이 받는 피해 +40% 8초', ultAdd: [{ k: 'debuff', to: 'e1', s: 'vuln', v: 0.4, d: 8 }] },
  },
  nia: {
    name: '니아', title: '달밤의 낭독자', temper: 'shade', role: 'support', row: 'mid', hp: 880, atk: 50, spr: 6, ultCd: 30,
    look: { skin: '#f7e4dc', hair: '#7a5ad6', style: 'bob', bangs: 'split', eye: '#ffd45e', eyes: 'sleepy', outfit: '#3a2f6b', trim: '#ffd45e', acc: 'none', weapon: 'book' },
    bio: '나지막이 읽어 주는 대사 한 줄에 동료들의 어깨가 펴진다.', join: '…한 줄 읽어 드릴까요.',
    adlib: { name: '낭독', fx: [{ k: 'buff', to: 'aAll', s: 'atk', v: 0.2, d: 6 }, { k: 'heal', to: 'aAll', p: 0.08 }] },
    ult: { name: '자장가 독백', fx: [{ k: 'dmg', to: 'eAll', m: 3.0 }, { k: 'debuff', to: 'eAll', s: 'weak', v: 0.25, d: 6 }] },
    awaken: { desc: '하이라이트를 쓸 때 아군 전체 SP +20', ultAdd: [{ k: 'sp', to: 'aAll', v: 20 }] },
  },
  bark: {
    name: '바크', title: '늑대 탈 배우', temper: 'shade', role: 'tank', row: 'front', hp: 1420, atk: 50, spr: 5, ultCd: 30,
    look: { skin: '#e2bfa3', hair: '#5a5a6b', style: 'spiky', bangs: 'straight', eye: '#ffc83d', eyes: 'sharp', outfit: '#4a3a5a', trim: '#c9c9d6', acc: 'catears', weapon: 'sword' },
    bio: '악역 전문. 무대 밖에선 강아지를 무서워한다.', join: '크르릉… 이 정도면 무섭지?',
    adlib: { name: '으르렁', fx: [{ k: 'heal', to: 'self', p: 0.3 }] },
    ult: { name: '보름달 난동', fx: [{ k: 'dmg', to: 'eAll', m: 3.0 }, { k: 'buff', to: 'self', s: 'aspd', v: 1.0, d: 10 }] },
    awaken: { desc: '하이라이트 동안 주는 피해 +40%', ultAdd: [{ k: 'buff', to: 'self', s: 'out', v: 0.4, d: 10 }] },
  },
  aurora: {
    name: '오로라', title: '어느 역이든 되는 배우', temper: 'prism', role: 'dealer', row: 'mid', hp: 820, atk: 66, spr: 5, ultCd: 28,
    look: { skin: '#ffe9dc', hair: '#ff8ad1', hair2: '#7ad7ff', style: 'long', bangs: 'split', eye: '#3fd4c0', eyes: 'round', outfit: '#ffffff', trim: '#ff8ad1', acc: 'crown', weapon: 'fan' },
    bio: '배역에 맞춰 성격까지 바뀐다. 합류할 때 기질을 골라 줄 수 있다.', join: '어떤 역이 필요해? 말만 해.',
    passive: { name: '즉흥 연기', on: 'atk', chance: 0.25, fx: [{ k: 'dmg', to: 'eAll', m: 0.9, perSame: 0.15 }] },
    adlib: { name: '분위기 메이커', fx: [{ k: 'buff', to: 'aAll', s: 'atk', v: 0.25, d: 8 }, { k: 'dmg', to: 'eAll', m: 1.8 }] },
    ult: { name: '일인다역', fx: [{ k: 'dmg', to: 'eAll', m: 3.6, perSame: 0.12 }] },
    awaken: { desc: '같은 기질 동료 1명당 하이라이트 피해 추가 +10%', ultMod: { perSame: 0.22 } },
  },
};
Object.keys(CHARS).forEach(id => { const c = CHARS[id]; c.id = id; c.spMax = 100; c.sp0 = c.sp0 || 0; c.look.ph = id.charCodeAt(0) + id.length; });
const LEADS = ['lumi', 'moka', 'ciel'];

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
const REWARD = {
  battle: a => 8 + 2 * a, elite: a => 15 + 3 * a,
  boss: (a, star) => [14, 20, 26][star] + 2 * a,
  gift: a => 12 + 2 * a, note: 8,
};
const JOIN_STAGE = [0, 1, 1, 2, 2];
