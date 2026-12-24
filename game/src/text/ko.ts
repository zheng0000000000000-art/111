import type { ChoiceId } from '../core/events.ts';
import type { EndingId, EventId, RaceId, SpecialId, StaffId } from '../core/types.ts';

/** 화면에 나오는 모든 글 */
export const title = '이세계 개표소';
export const slots = ['용사', '마왕', '교황', '무효'] as const;
export const stages = [
  { name: '마을 회관 개표소', short: '마을' },
  { name: '영주의 성 개표소', short: '영지' },
  { name: '왕궁 대강당 개표소', short: '왕국' },
] as const;

export const staff: Record<StaffId, string> = {
  goblin: '고블린 개표원', golem: '골렘 분류기', circle: '판독 마법진', office: '회사원 전산팀',
};
export const bundle = '용지 묶음';

export const races: Record<RaceId, { name: string; lines: string[] }> = {
  human: { name: '회사원', lines: ['여기도 월말이 제일 바쁘네요.', '이 투표함, 결재는 어디서 받죠?', '야근 수당은 나오는 거죠?'] },
  orc: { name: '오크', lines: ['투표함. 무겁다. 받아라.', '싸움 말고 도장. 신기하다.', '줄 섰다. 두 시간. 잘 참았다.'] },
  slime: { name: '슬라임', lines: ['들고 오다가… 조금 녹았어요.', '말랑한 표도 한 표죠?', '도장이 자꾸 몸에 붙어요.'] },
  elf: { name: '엘프', lines: ['삼백 년을 기다린 선거랍니다.', '용지가 나무로 만든 건 아니겠지요?', '개표도 금방이네요. 한 십 년?'] },
  ghost: { name: '유령', lines: ['도장이… 자꾸 통과해서…', '저도 투표권이 있더라고요.', '생전엔 못 해 본 일이에요.'] },
  dragon: { name: '드래곤', lines: ['재채기는 안 했다. 아마도.', '금화 더미에서 겨우 찾아 왔다.', '내 나이면 열 표쯤 줘야지.'] },
};

export const specials: Record<SpecialId, string> = { slime: '녹은 표', ghost: '희미한 표', dragon: '그을린 표' };

export const tutorial = {
  sort: '도장이 찍힌 후보 상자에 넣어 주세요.',
  hire: '고블린을 고용할 수 있어요.',
  heat: '계속 세면 직원들도 신이 나요.',
};

export const desk = {
  ballotTitle: '이세계 투표용지',
  left: (n: number) => `남은 용지 ${n}묶음`,
  special: (name: string) => `${name}! 금화를 듬뿍 받아요`,
  wrong: '도장이 찍힌 칸을 다시 보세요',
  heatLost: '열기 초기화',
  wrongInvalid: '도장이 없거나 두 칸이면 무효예요',
  letter: (n: number) => `편지 ${n}통`,
};

export const info = {
  gold: '금화', progress: '개표율', heat: '열기', standings: '판세', faith: '신앙', fraud: '검은손',
  rate: (rate: string) => `초당 ${rate}표`, multiplier: (x: string) => `직원 속도 ${x}배`,
};

export const shop = {
  rate: (rate: string) => `초당 ${rate}표`,
  bundle: (from: string, to: string) => `한 번에 ${from}장 → ${to}장`,
  cost: (cost: string) => `금화 ${cost}`,
  locked: '???',
  opensAt: (stage: string) => `${stage}에서 열려요`,
};

export const guests: Record<'imp' | 'demonKing' | 'nun' | 'pope', string> = {
  imp: '임프', demonKing: '마왕', nun: '수녀', pope: '교황',
};

interface EventText { title: string; body: string; guestLine: string; choices: Partial<Record<ChoiceId, string>> }
export const events: Record<EventId, EventText> = {
  demon1: {
    title: '묵직한 주머니',
    guestLine: '흠흠. 지나가던 임프입니다.',
    body: '임프가 책상에 금화 주머니를 슬쩍 내려놓는다. “상자 하나만 못 본 척해 주시죠. 아주 작은 상자예요.”',
    choices: { accept: '주머니를 서랍에 넣는다', refuse: '큰 소리로 돌려보낸다' },
  },
  church1: {
    title: '작은 제단',
    guestLine: '빛이 함께하기를. 잠깐이면 돼요.',
    body: '눈송이 목걸이를 한 수녀가 묻는다. “개표소 구석에 작은 제단을 놓아도 될까요? 기도하면 손이 덜 시리답니다.”',
    choices: { accept: '구석 자리를 내준다', refuse: '정중히 거절한다' },
  },
  demon2: {
    title: '똑같은 투표함',
    guestLine: '어라, 상자가 두 개네요? 신기해라.',
    body: '분명 하나였던 투표함이 두 개가 됐다. 하나는 아직 잉크가 덜 말랐다. 임프가 휘파람을 불며 천장을 본다.',
    choices: { accept: '잉크가 마르길 기다린다', refuse: '가짜 상자를 걷어찬다' },
  },
  church2: {
    title: '개표소 성가대',
    guestLine: '아아아— 아, 목 푸는 중이에요.',
    body: '성가대가 개표 시간에 맞춰 노래하겠다고 한다. 박자가 도장 찍는 속도와 묘하게 맞는다. 소문을 들은 이웃 마을도 몰려온다.',
    choices: { accept: '무대를 만들어 준다', refuse: '조용히 해 달라고 한다' },
  },
  demon3: {
    title: '집계판의 임프',
    guestLine: '숫자 8은 왜 이리 쓰기 어려울까요.',
    body: '집계판의 숫자를 고쳐 쓰던 임프와 눈이 마주쳤다. 임프가 분필을 등 뒤로 숨기고, 주머니를 앞으로 내민다.',
    choices: { accept: '분필을 새로 건넨다', refuse: '집계판을 지키게 한다' },
  },
  church3: {
    title: '고블린 단체 세례',
    guestLine: '물이 좀 많이 필요하겠어요.',
    body: '고블린들이 단체로 세례를 받고 싶어 한다. 이유를 물으니 “간식을 준대서”란다. 수녀는 그것도 믿음이라고 한다.',
    choices: { accept: '반차를 내준다', refuse: '근무 시간임을 알린다' },
  },
  demon4: {
    title: '백지 수표',
    guestLine: '짐이 직접 왔다. 놀랐는가?',
    body: '마왕이 창구 앞에 직접 줄을 섰다. 차례가 오자 백지 수표를 내민다. “금액은 네가 적어라. 표는 짐이 적겠다.”',
    choices: { accept: '동그라미를 잔뜩 적는다', refuse: '줄 끝으로 돌려보낸다' },
  },
  church4: {
    title: '성지 선포',
    guestLine: '이곳에서 아주 밝은 빛을 보았소.',
    body: '교황이 이 개표소를 성지로 선포하겠다고 한다. 벌써 순례객이 줄을 섰고, 기념품 가게 자리까지 봐 두었다.',
    choices: { accept: '현판을 걸게 해 준다', refuse: '여기는 개표소라고 한다' },
  },
  conscience: {
    title: '창고에서 나온 것',
    guestLine: '……창고 문이 열려 있다.',
    body: '빗자루를 찾다가 진짜 투표함을 발견했다. 바꿔치기한 표가 모두 그대로 들어 있다. 아직은 되돌릴 수 있다.',
    choices: { restore: '모두 제자리로 되돌린다', ignore: '못 본 걸로 한다', burn: '이것마저 난로에 태운다' },
  },
};

export const effects = {
  bribe: (gold: string) => `금화 +${gold} · 용사와 교황 표의 7%가 마왕 표로 바뀜`,
  faith: '앞으로 세는 표에서 교황 +5%p, 용사 -5%p · 열기가 천천히 식음',
  refuse: '직원들이 박수를 침 · 열기 100',
  restore: '마왕 표로 바뀐 표가 모두 돌아옴',
  ignore: '달라지는 것 없음',
};

export const eventNote = '개표는 계속되고 있어요. 나중에 답해도 괜찮아요.';

export const result = {
  title: (stage: string) => `${stage} 개표 완료`,
  first: (name: string) => `${name} 후보가 앞섰습니다.`,
  letters: (n: number) => `아직 답하지 않은 편지가 ${n}통 있어요. 넘어가면 돌려보낸 것으로 봅니다.`,
  openLetter: '편지 열기',
  next: (stage: string) => `${stage}로 가기`,
  announce: '당선자 발표',
};

export const endings: Record<EndingId, { title: string; body: string }> = {
  hero: {
    title: '용사 당선',
    body: '부정도 기적도 없이, 이세계의 첫 당선자가 나왔다. 용사는 검 대신 펜을 들고 첫 공약을 발표했다. 마왕과의 연정이다. 개표소는 한동안 조용했고, 곧 누군가 박수를 쳤다.',
  },
  demon: {
    title: '마왕 당선',
    body: '천 년을 싸워도 못 얻은 왕좌를 금화 몇 주머니로 샀다. 마왕은 조금 허무한 얼굴로 앉아, 당신에게 장관 자리를 내민다. 부서 이름은 아직 비밀이고, 입막음용이라는 것만 모두가 안다.',
  },
  pope: {
    title: '교황 당선',
    body: '취임식은 그대로 예배가 됐다. 표를 세던 고블린들이 성가대석에 앉았고, 당신의 책상은 성물이 됐다. 다음 선거일은 신탁으로 정한다고 한다. 신탁은 아직 말이 없다.',
  },
  void: {
    title: '선거 무효',
    body: '마왕의 금화와 교회의 현판이 같은 서랍에서 나왔다. 이세계 선거 감시단이 문을 박차고 들어왔고, 용사까지 포함해 모두가 끌려갔다. 당신은 마지막으로 끌려가며 불을 껐다. 전기세는 아껴야 한다.',
  },
};
export const endingUi = { votes: '최종 득표', next: '다음 선거 열기', bonus: '도장과 본 엔딩은 다음 선거에도 남아요.' };

export const stampBoard = {
  title: '도장판',
  summary: (n: number, percent: number) => `도장 ${n}/16 · 직원 생산 +${percent}%`,
  endings: '본 엔딩',
  endingHints: {
    hero: '아무것도 받지 않으면…', demon: '서랍이 금화로 가득 차면…', pope: '빛을 자꾸 들이면…', void: '양쪽 모두에게 친절하면…',
  } satisfies Record<EndingId, string>,
  toast: (name: string) => `도장을 받았어요: ${name}`,
  hidden: '???',
  hiddenGoal: '아직 만나지 못했어요',
};
export const stamps: Record<string, { name: string; goal: string }> = {
  first: { name: '역사적인 첫 표', goal: '용지 1장 분류' },
  hundred: { name: '손에 익었다', goal: '용지 100장 분류' },
  thousand: { name: '개표의 달인', goal: '용지 1,000장 분류' },
  streak: { name: '이의 없음', goal: '50장 연속으로 맞게 분류' },
  invalid: { name: '매의 눈', goal: '무효표 50장 찾아내기' },
  heat: { name: '달아오른 개표소', goal: '열기 100 도달' },
  heatHold: { name: '식을 틈이 없다', goal: '열기 100을 60초 유지' },
  slime: { name: '끈적한 민심', goal: '녹은 표 10장' },
  ghost: { name: '보일 듯 말 듯', goal: '희미한 표 10장' },
  dragon: { name: '뜨거운 민심', goal: '그을린 표 10장' },
  goblin: { name: '고블린 노조', goal: '고블린 개표원 10명' },
  golem: { name: '돌처럼 성실하게', goal: '골렘 분류기 10대' },
  circle: { name: '마법 같은 개표', goal: '판독 마법진 10개' },
  office: { name: '전 부서 야근', goal: '회사원 전산팀 5개' },
  fief: { name: '재검표 결과 이상 없음', goal: '영지 개표 완료' },
  allEndings: { name: '민주주의의 완성', goal: '용사, 마왕, 교황의 엔딩을 모두 보기' },
};

export const offline = {
  title: '다녀오셨어요?',
  body: (time: string, votes: string, gold: string) =>
    `${time} 동안 직원들이 ${votes}표를 세고 금화 ${gold}개를 벌었어요.`,
  ok: '이어서 세기',
};

export const settings = {
  title: '설정', sound: '소리', motion: '움직임 줄이기',
  exportLabel: '저장 내보내기', copy: '복사', copied: '복사했어요', copyFailed: '복사하지 못했어요. 글자를 직접 선택해 주세요.',
  importLabel: '저장 가져오기', importButton: '가져오기',
  importFailed: '읽을 수 없는 저장이에요. 지금 진행은 그대로예요.', importDone: '저장을 가져왔어요.',
  reset: '처음부터 다시', resetConfirm: '정말 지우기 (한 번 더 누르기)', resetNote: '도장과 엔딩까지 모두 지워져요.',
};

export const notices = {
  corrupt: '저장을 읽을 수 없어 새로 시작했어요. 원래 저장은 따로 보관해 두었어요.',
  unavailable: '이 브라우저에서는 저장할 수 없어요. 창을 닫으면 진행이 사라져요.',
  otherTab: '다른 탭에서 게임을 열었어요',
  otherTabBody: '진행이 섞이지 않도록 이 탭은 멈췄어요.',
  continueHere: '여기서 계속하기',
};
export const close = '닫기';
