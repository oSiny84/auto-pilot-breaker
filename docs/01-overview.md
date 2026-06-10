# 01. 프로젝트 개요와 의사결정 기록

## 1. 무엇을 하는 앱인가

"내 생각대로 살기"는 **시간별 질문 기반 자기 관찰 도구**다. 단순 일기장이 아니다.

- 하루 중 정해진 시간(기본 6회: 11:00 / 13:30 / 15:15 / 17:00 / 19:30 / 21:00)에 알림이 온다.
- 알림을 탭하면 그 시간의 질문에 답하는 화면이 열린다.
- 답변에는 감정 · 에너지(1~5) · 방향성(원하는 삶/싫은 삶/모름) · 회피 유형 · 태그 · 다음 행동을
  **원하는 것만 골라** 붙일 수 있다 (전부 선택 사항, 건너뛰기 가능).
- 쌓인 기록으로 통계(감정 빈도, 에너지 추이, 회피 패턴, 방향성 비율)를 보여주고,
  Markdown/JSON/CSV 및 **AI 상담용 프롬프트**로 내보낼 수 있다.

제품 포지션(중요 — UI 문구 작성 시 지킬 것):

> 자기 관찰, 행동 기록, 회피 패턴 파악, 정체성 방향 점검을 돕는 **개인 기록 도구**.
> 정신건강 **진단/치료 앱이 아니다.** "진단", "치료", "우울증 판별" 같은 표현 금지.
> 자책 방지 문구가 앱 내 상시 노출됨: *"이 기록은 나를 비난하기 위한 것이 아니라,
> 내가 반복하는 패턴을 보기 위한 도구입니다."*

## 2. 기술 스택

| 영역 | 선택 | 위치 |
| --- | --- | --- |
| 빌드/번들 | Vite 5 + `vite-plugin-pwa` (injectManifest) | `vite.config.ts` |
| UI | React 18, 인라인 스타일 + 토큰 | `src/screens`, `src/components`, `src/styles/theme.ts` |
| 언어 | TypeScript **strict** (`any` 금지 기조) | `tsconfig.json` |
| 라우팅 | react-router-dom v6 | `src/app/App.tsx` |
| 상태관리 | Zustand 5 (스토어 1개) | `src/store/useAppStore.ts` |
| 저장소 | IndexedDB (`idb` 래퍼) | `src/db/*` |
| 날짜 | date-fns 4 (+ko 로케일) | `src/utils/date.ts` |
| 알림(웹) | Notification API + 커스텀 서비스워커 | `src/sw.ts`, `src/services/notificationService.ts` |
| 알림(네이티브) | Capacitor 8 + `@capacitor/local-notifications` | 동일 서비스 파일 내 분기 |
| 네이티브 셸 | Capacitor Android (웹뷰 래핑) | `android/`, `capacitor.config.ts` |
| 배포(웹) | Vercel 정적 배포 | `vercel.json` |

## 3. 아키텍처 의사결정 기록 (ADR)

> 코드만 봐서는 "왜"를 알 수 없는 결정들. 변경하려면 여기 근거를 먼저 반박할 것.

### ADR-1. Expo/React Native 대신 순수 웹 PWA (Vite + React)

- **배경**: 최초 기획서는 Expo + expo-sqlite + expo-notifications를 나열했지만,
  동시에 "아무튼 PWA로 만들어서 Vercel에 배포"를 핵심 요구로 명시했다.
- **결정**: Vercel 서버리스 배포가 우선이므로 순수 웹 스택 채택. Expo의 웹 지원은
  네이티브 모듈(sqlite/notifications) 쪽이 약해서 PWA 목적에 부적합.
- **결과**: 웹 배포는 zero-config. 네이티브 기능(정시 알림)은 ADR-3으로 보완.

### ADR-2. SQLite 대신 IndexedDB

- **배경**: 기획서는 SQLite 스키마를 제시했다.
- **결정**: 무서버 브라우저 환경에서 가장 안정적인 저장소는 IndexedDB.
  sql.js(WASM SQLite)는 메모리 DB를 수동 직렬화해야 해서 **기록 유실 위험**이 있다.
  이 앱의 데이터는 장기 누적되는 개인 기록이라 쓰기 즉시 영속이 필수.
- **유지한 것**: 논리 모델(테이블 2개·컬럼·관계)과 Repository 계층은 SQLite 설계 그대로.
  나중에 네이티브 SQLite로 갈아타려면 `src/db/*Repository.ts` 구현만 교체하면 된다.
- **차이점 한 가지**: 기획서는 `tags`를 JSON 문자열로 저장하라 했지만, IndexedDB는
  구조화 객체를 그대로 저장하므로 `tags: string[]` 배열로 저장한다 (직렬화 불필요).

### ADR-3. 정시 알림을 위해 Capacitor 네이티브 래핑 추가

- **배경**: 무서버 웹 PWA는 **앱이 완전히 닫혀 있을 때 정확한 시각의 알림을 보장할 수 없다**
  (브라우저가 서비스워커를 종료; setTimeout 비영속). 이 앱의 핵심 UX가 정시 알림이다.
- **검토한 대안**: ① 풀 네이티브 재작성(Expo) — 코드 전부 버림, 기각.
  ② Web Push + 서버 — "무서버" 원칙 위배, 기각. ③ **Capacitor 래핑 — 채택.**
- **결정**: 웹 코드를 그대로 안드로이드 웹뷰로 감싸고 `@capacitor/local-notifications`로
  OS 알람 등록(매일 반복, `allowWhileIdle`, 재부팅 복원). 웹 빌드는 손대지 않음.
- **결과**: `notificationService.ts` 하나가 `Capacitor.isNativePlatform()`으로 분기.
  나머지 코드는 플랫폼을 모른다.

### ADR-4. 서비스워커 전략: generateSW 대신 injectManifest

- **이유**: 웹 알림 클릭 시 해당 질문 화면으로 라우팅하려면 `notificationclick` 핸들러가
  필요하다. 자동 생성 SW로는 불가능해서 커스텀 SW(`src/sw.ts`)를 직접 작성하고
  vite-plugin-pwa는 프리캐시 매니페스트 주입만 담당.

### ADR-5. 모든 입력 항목은 선택 사항 (강제 입력 제거)

- **배경**: 초기 구현은 답변/감정/에너지/다음행동을 필수로 강제했다. 사용자가
  "하고 싶은 것만 기록하고 싶다"고 명시적으로 요구.
- **결정**: 단 한 가지라도 입력하면 저장 가능. 완전히 빈 저장만 차단.
  새 기록 화면에 "오늘은 건너뛰기" 버튼 제공(아무것도 저장 안 함).
- **함의**: 모든 통계 계산은 **필드 부재를 전제**로 작성돼 있다 (`energyScore`가 있는
  것만 평균, `emotion`이 있는 것만 빈도 등). 새 통계를 추가할 때도 이 전제를 지킬 것.

### ADR-6. 차트 라이브러리 미사용

- 통계 화면은 CSS 막대/바 차트로 구현. 의존성·번들 최소화가 이유이며 의도적.
  추후 리치 차트가 필요하면 recharts 등으로 교체 가능 (`StatsScreen.tsx`만 수정).

## 4. 이름 변천 (혼동 주의)

- 폴더/패키지/appId: `auto-pilot-breaker`, `com.autopilotbreaker.app` (초기 이름 유지)
- 사용자 노출 이름: **"내 생각대로 살기"** (`APP_NAME`, 안드로이드 `strings.xml`, PWA manifest)
- appId는 설치 식별자이므로 **바꾸면 기존 설치와 별개 앱이 된다.** 바꾸지 말 것.
