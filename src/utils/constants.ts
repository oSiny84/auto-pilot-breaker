import type { Direction } from '../types';

export const APP_NAME = '내 생각대로 살기';
/** Notification title shown at the top of each reminder. */
export const NOTIFICATION_TITLE = '내 생각대로 살기';

/** Dark theme palette (spec section 10). */
export const COLORS = {
  background: '#0F1115',
  card: '#1A1D24',
  cardAlt: '#21252E',
  primary: '#F5C542',
  text: '#F5F5F5',
  subText: '#A0A0A0',
  danger: '#FF6B6B',
  success: '#6BCB77',
  warning: '#E8A23D',
  border: '#2A2F3A',
  overlay: 'rgba(0, 0, 0, 0.6)',
} as const;

/** Default emotion options (spec section 2.2). Free-form strings are allowed. */
export const EMOTIONS = [
  '분노',
  '불안',
  '무기력',
  '슬픔',
  '압박감',
  '귀찮음',
  '평온',
  '몰입',
  '성취감',
  '자유로움',
  '살아있음',
  '죽어있음',
] as const;

export const ALIVE_EMOTION = '살아있음';
export const DEAD_EMOTION = '죽어있음';

/** Emotions treated as "energising" — used only for subtle UI coloring. */
export const POSITIVE_EMOTIONS: string[] = [
  '평온',
  '몰입',
  '성취감',
  '자유로움',
  '살아있음',
];

/** Default avoidance types (spec section 2.2). */
export const AVOIDANCE_TYPES = [
  '어려운 일 회피',
  '불편한 대화 회피',
  '결정 회피',
  '감정 회피',
  '책임 회피',
  '휴식 회피',
  '자기 돌봄 회피',
  '기타',
] as const;

export interface DirectionOption {
  value: Direction;
  label: string;
  short: string;
}

/** Direction options (spec section 2.2). */
export const DIRECTIONS: DirectionOption[] = [
  { value: 'WANTED_LIFE', label: '원하는 삶으로 가는 중', short: '원하는 삶' },
  { value: 'HATED_LIFE', label: '싫어하는 삶으로 가는 중', short: '싫은 삶' },
  { value: 'UNKNOWN', label: '잘 모르겠음', short: '모르겠음' },
];

export const DIRECTION_LABEL: Record<Direction, string> = {
  WANTED_LIFE: '원하는 삶으로 가는 중',
  HATED_LIFE: '싫어하는 삶으로 가는 중',
  UNKNOWN: '잘 모르겠음',
};

export const DIRECTION_SHORT: Record<Direction, string> = {
  WANTED_LIFE: '원하는 삶',
  HATED_LIFE: '싫은 삶',
  UNKNOWN: '모르겠음',
};

export const ENERGY_MIN = 1;
export const ENERGY_MAX = 5;

/** Seed questions inserted on first launch (spec section 12). */
export const DEFAULT_QUESTIONS: { time: string; text: string }[] = [
  { time: '11:00', text: '지금 이 일을 함으로써 회피하고 있는 것은 무엇인가?' },
  {
    time: '13:30',
    text: '누군가 지난 2시간을 촬영했다면, 내가 인생에서 무엇을 원한다고 생각할까?',
  },
  { time: '15:15', text: '나는 지금 혐오하는 삶으로 가고 있는가? 원하는 삶으로 가고 있는가?' },
  { time: '17:00', text: '중요하지 않은 척하고 있는 가장 중요한 일은 무엇인가?' },
  {
    time: '19:30',
    text: '오늘 정체성을 방어하기 위해 한 행동은 무엇인가? 진정한 욕구가 아닌 것.',
  },
  { time: '21:00', text: '오늘 언제 가장 살아있음을 느꼈고, 언제 죽어있음을 느꼈는가?' },
];

/** Non-blaming reminder shown in the app (spec section 17). */
export const NON_BLAME_MESSAGE =
  '이 기록은 나를 비난하기 위한 것이 아니라, 내가 반복하는 패턴을 보기 위한 도구입니다.';

/** App positioning statement (spec section 17). */
export const APP_POSITION =
  '자기 관찰, 행동 기록, 회피 패턴 파악, 정체성 방향 점검을 돕는 개인 기록 도구';

/** AI coaching prompt prepended to exports (spec section 4). */
export const AI_COACHING_PROMPT = `# AI 상담 요청 프롬프트

아래는 내가 일정 기간 동안 기록한 자기 관찰 데이터이다.
너는 심리상담사처럼 진단하지 말고, 실무적인 코치처럼 분석해줘.

다음 관점으로 분석해줘.

1. 내가 반복적으로 회피하는 것은 무엇인가?
2. 내가 자주 느끼는 감정 패턴은 무엇인가?
3. 내가 원하는 삶과 싫어하는 삶의 차이는 무엇인가?
4. 내가 방어하고 있는 정체성은 무엇인가?
5. 내 에너지가 살아나는 순간과 죽어가는 순간은 무엇인가?
6. 지금 당장 바꿔야 할 작은 행동 3가지는 무엇인가?
7. 내가 자책하지 않고 개선하기 위한 현실적인 루틴은 무엇인가?

주의사항:
- 의학적 진단은 하지 말 것
- 과도한 긍정이나 위로만 하지 말 것
- 내 답변 근거를 인용해서 분석할 것
- 실행 가능한 행동으로 정리할 것
- 표로 요약할 것
`;

// Storage keys
export const DB_NAME = 'auto-pilot-breaker';
export const DB_VERSION = 1;
export const NOTIF_ENABLED_KEY = 'apb.notifications.enabled';
export const NOTIF_SCHEDULE_KEY = 'apb.notifications.schedule';
