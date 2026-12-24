import type { ChoiceId } from '../core/events.ts';
import type { EndingId, EventId, RaceId, SpecialId, StaffId } from '../core/types.ts';

/** 화면에 나오는 모든 글 */
export const title = '이세계 개표소';
export const slots = ['용사', '마왕', '교황', '무효'] as const;
export const stages = [
  { name: '마을 회관 개표소', short: '마을', to: '마을로' },
  { name: '영주의 성 개표소', short: '영지', to: '영지로' },
  { name: '왕궁 대강당 개표소', short: '왕국', to: '왕국으로' },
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
  left: (n: number) => `이 상자 ${n}장 남음`,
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

export const eventNote = '개표는 계속되고 있어요. 읽는 동안에는 기다려 줘요. 답하지 않고 닫으면 30초 안에 돌아가요.';
export const departures: Record<keyof typeof guests | 'conscience', string> = {
  imp: '임프가 기다리다 돌아갔어요.', demonKing: '마왕이 기다리다 돌아갔어요.',
  nun: '수녀가 기다리다 돌아갔어요.', pope: '교황이 기다리다 돌아갔어요.', conscience: '창고 문이 다시 닫혔어요.',
};

export const result = {
  title: (stage: string) => `${stage} 개표 완료`,
  first: (name: string) => `${name} 후보가 앞섰습니다.`,
  letters: (n: number) => `아직 답하지 않은 편지가 ${n}통 있어요. 넘어가면 돌려보낸 것으로 봅니다.`,
  openLetter: '편지 열기',
  next: (to: string) => `${to} 가기`,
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

export const day = {
  count: (day: number, all: number) => `${day}일째 / ${all}일`,
  stage: (stage: string, percent: string) => `${stage} ${percent}%`,
  leftLabel: '오늘 남은 표',
  left: (votes: string) => `오늘 남은 ${votes}표`,
};

interface Article { head: string; body: string }
export const news = {
  name: '이세계 일보',
  open: '신문', fresh: '새 신문',
  date: (day: number) => `선거 ${day}일째 밤`,
  tally: '오늘의 정산', votes: '센 표', gold: '번 금화', sorted: '손으로 분류', wrong: '실수', bonus: '실수 없는 하루',
  ballots: (n: string) => `${n}장`, times: (n: string) => `${n}번`,
  prev: '이전 신문', next: '다음 신문',
  arrived: (day: number) => `${day}일째가 끝나 새 신문이 왔어요.`,
  away: (n: number) => `그사이 신문이 ${n}장 왔어요.`,
};

/** 날마다 하나씩. 1일째부터 13일째까지 */
export const daily: readonly Article[] = [
  { head: '이세계 첫 개표 시작', body: '마을 회관에 불이 밤새 켜져 있었다. 주민들은 “표를 세는 걸 구경하는 게 표 찍는 것보다 재미있다”고 했다.' },
  { head: '영주의 성, 투표함으로 가득', body: '영주는 침실까지 투표함에 내줬다. 요즘은 마구간에서 자는데, 말이 코를 골아 괴롭다고 한다.' },
  { head: '고블린 노조, 야근 수당 요구', body: '요구안은 세 가지다. 간식, 더 많은 간식, 그리고 의자. 의자는 협상할 수 있다고 한다.' },
  { head: '영지 개표 마지막 밤', body: '골렘 한 대가 도장 자국을 보고 눈물을 흘렸다는 소문이 돌았다. 확인해 보니 지붕이 새고 있었다.' },
  { head: '왕궁 대강당, 개표소로', body: '왕실 무도회는 무기한 연기됐다. 드레스를 맞춘 드래곤이 크게 낙심했다.' },
  { head: '여론조사 “점쟁이보다 정확”', body: '점쟁이 협회는 반발했다. 협회장은 “이 기사가 나올 줄 알고 있었다”고 말했다.' },
  { head: '유령 유권자 급증', body: '선거 관리소는 살아 있는지 묻는 칸을 없애기로 했다. 유령들은 조용히 환영했다. 정말 조용했다.' },
  { head: '회사원 “여기가 전 직장보다 낫다”', body: '이유를 묻자 “상사가 돌이라 말이 없다”고 답했다. 골렘은 논평하지 않았다.' },
  { head: '슬라임, 도장과 한 몸 되다', body: '도장은 사흘 만에 무사히 나왔다. 슬라임은 가슴 한가운데 찍힌 자국이 마음에 든다고 한다.' },
  { head: '엘프, 드디어 투표 마쳐', body: '기표소에 들어간 지 아홉 날 만이다. “신중했을 뿐”이라며, 다음 선거는 좀 더 천천히 하겠다고 했다.' },
  { head: '종이값 두 배로', body: '드래곤이 재채기를 한 날부터다. 드래곤은 “그날은 아니었다”고 했다. 어느 날인지는 말하지 않았다.' },
  { head: '세 후보, 나란히 줄 서다', body: '구내식당 앞이었다. 메뉴는 버섯 수프. 세 후보가 처음으로 의견을 모아, 짜다고 했다.' },
  { head: '내일, 당선자가 나온다', body: '광장에는 벌써 돗자리가 깔렸다. 표를 센 사람에게도 박수를 보내자는 의견이 나왔다. 본지도 찬성한다.' },
];

/** 편지에 어떻게 답했는지에 따라 나오는 기사 */
export const reactions: Record<EventId, Partial<Record<ChoiceId, Article>>> = {
  demon1: {
    accept: { head: '투표함, 밤새 무거워져', body: '한 목격자는 “상자가 혼자 걸어 들어갔다”고 했다. 발이 여섯 개였다고 한다.' },
    refuse: { head: '개표소에서 쫓겨난 임프', body: '“지나가던 길이었다”고 거듭 주장했다. 손에 든 주머니는 도시락이라고 한다.' },
  },
  church1: {
    accept: { head: '개표소에 작은 제단', body: '빛이 들어 밤에도 글씨가 잘 보인다. 등유 상인은 울상이다.' },
    refuse: { head: '제단, 다른 구석 찾는 중', body: '수녀는 웃으며 돌아섰다. 다만 눈송이 하나를 떨어뜨리고 갔다.' },
  },
  demon2: {
    accept: { head: '쌍둥이 투표함 화제', body: '똑같이 생긴 두 상자를 두고 “기적”이라는 말이 나왔다. 한쪽에서는 아직 잉크 냄새가 난다.' },
    refuse: { head: '가짜 투표함, 하늘을 날다', body: '걷어차인 상자는 성벽을 넘어 연못에 빠졌다. 구경꾼 넷이 점수를 매겼다. 평균 9점.' },
  },
  church2: {
    accept: { head: '개표소 성가대 첫 공연', body: '박자에 맞춰 도장 소리가 울렸다. 앙코르 요청에 표를 한 번 더 셀 뻔했다.' },
    refuse: { head: '성가대, 뒷산에서 연습', body: '메아리까지 합쳐 4부 합창이 됐다. 산짐승들의 반응은 엇갈렸다.' },
  },
  demon3: {
    accept: { head: '집계판 숫자, 유난히 8이 많아', body: '관계자는 “8은 원래 흔한 숫자”라고 설명했다. 분필은 새것이었다.' },
    refuse: { head: '집계판 앞에 골렘 배치', body: '밤새 눈 한 번 깜빡이지 않았다. 원래 눈꺼풀이 없다.' },
  },
  church3: {
    accept: { head: '고블린 마흔 명, 단체 세례', body: '간식은 3분 만에 동났다. 신앙심은 아직 남아 있다고 한다.' },
    refuse: { head: '세례식 대신 정상 근무', body: '고블린들은 아쉬워했지만, 간식은 따로 받아 왔다.' },
  },
  demon4: {
    accept: { head: '마왕, 백지 수표 들고 방문', body: '은행은 동그라미를 세다가 밤을 넘겼다. 마왕은 “원래 셈이 약하다”고 했다.' },
    refuse: { head: '마왕, 줄 맨 끝에 서다', body: '두 시간을 기다렸다. 앞에 선 오크가 사탕을 나눠 줬다고 한다.' },
  },
  church4: {
    accept: { head: '개표소, 성지가 되다', body: '첫날부터 순례객이 몰렸다. 기념품은 도장 모양 비누. 물에 넣으면 무효가 된다.' },
    refuse: { head: '“여기는 개표소입니다”', body: '교황은 고개를 끄덕이고 돌아갔다. 기념품 가게는 계약금을 돌려받지 못했다.' },
  },
  conscience: {
    restore: { head: '사라졌던 투표함, 모두 돌아와', body: '누가 가져다 놓았는지는 알려지지 않았다. 빗자루만 문 앞에 가지런히 놓여 있었다.' },
    ignore: { head: '창고 문, 다시 잠겨', body: '열쇠를 가진 사람은 많지 않다. 본지의 질문에는 모두 날씨 이야기로 답했다.' },
    burn: { head: '개표소 난로, 이상하게 따뜻', body: '한겨울에 창문을 열어 둘 정도였다. 굴뚝에서 도장 자국 같은 연기가 올랐다.' },
  },
};
