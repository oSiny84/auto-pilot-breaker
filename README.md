# 내 생각대로 살기 (Auto-Pilot Breaker)

> 📐 **개발자라면 [docs/](docs/README.md) 먼저 보세요** — 아키텍처, UML 다이어그램(Mermaid),
> 데이터 모델(ERD), 핵심 흐름 시퀀스, 의사결정 기록(ADR), 빌드/배포 가이드가 정리돼 있습니다.

정해진 시간마다 질문 알림을 받고 짧게 답하며 **회피 패턴 · 감정 · 에너지 · 정체성 방향**을
관찰하는 개인 기록 도구입니다. 단순 일기장이 아니라 *시간별 질문 기반 자기 관찰 시스템*이며,
데이터는 **서버 없이 로컬에 저장**됩니다.

> 이 기록은 나를 비난하기 위한 것이 아니라, 내가 반복하는 패턴을 보기 위한 도구입니다.

---

## 기술 스택 (PWA · Vercel 배포용)

원본 기획은 React Native/Expo였지만, **"PWA로 만들어 Vercel에 배포"** 라는 핵심 요구에 맞춰
웹 PWA 스택으로 구현했습니다.

| 영역 | 사용 기술 | 비고 |
| --- | --- | --- |
| 빌드/프레임워크 | **Vite + React 18 + TypeScript(strict)** | Expo 대신 순수 웹 PWA |
| 라우팅 | **react-router-dom** | React Navigation 대체(웹) |
| 상태관리 | **Zustand** | 기획 그대로 |
| 로컬 저장 | **IndexedDB (`idb`)** | `expo-sqlite` 대체. 동일한 데이터 모델, 매 쓰기마다 영속화 |
| 알림(웹) | **Notification API + Service Worker** | 웹 PWA 경로(제약은 아래 참고) |
| 알림(앱) | **Capacitor + @capacitor/local-notifications** | 안드로이드 네이티브 OS 알람(앱 꺼져도 정시) |
| 네이티브 셸 | **Capacitor (android)** | 같은 웹 코드로 APK 빌드 |
| 날짜 | **date-fns** | 기획 그대로 |
| 내보내기/공유 | **Web Share API + 다운로드** | `expo-sharing/expo-file-system` 대체 |
| PWA | **vite-plugin-pwa (injectManifest)** | 커스텀 SW로 알림 클릭 처리 |

> **왜 SQLite가 아니라 IndexedDB?** 무서버 PWA에서 가장 안정적인 로컬 저장소이기 때문입니다.
> `database.ts` / `migrations.ts` / repository 구조와 데이터 모델(questions, entries)은
> 기획의 SQLite 설계와 동일하게 유지했습니다. 나중에 네이티브 빌드로 가더라도 repository 계층만
> 교체하면 됩니다.

---

## 실행 방법

사전 준비: **Node 18+** (개발은 Node 24에서 확인).

```bash
# 1) 의존성 설치
npm install

# 2) 개발 서버 (http://localhost:5173)
npm run dev

# 3) 타입 체크
npm run typecheck

# 4) 프로덕션 빌드 (dist/)
npm run build

# 5) 빌드 결과 로컬 미리보기 (http://localhost:4173)
npm run preview

# (선택) 아이콘 PNG 재생성 — public/icons/icon.svg 수정 후
npm run icons
```

### 모바일(안드로이드)에서 테스트

- PWA의 설치·알림·서비스워커는 **HTTPS** 또는 `localhost`에서만 동작합니다.
- 같은 와이파이의 휴대폰에서 보려면: `npm run dev` 후 터미널에 표시되는
  `http://<PC-IP>:5173` 로 접속하세요(서비스워커/알림은 HTTPS가 아니면 제한될 수 있음).
- 가장 확실한 방법은 **Vercel에 배포한 HTTPS 주소**를 휴대폰 Chrome에서 열고
  "홈 화면에 추가"로 설치한 뒤 테스트하는 것입니다.

---

## Vercel 배포

이 저장소는 Vercel 무설정 배포에 맞춰져 있습니다(`vercel.json` 포함).

**방법 A — Git 연동(권장)**
1. GitHub 등에 푸시
2. Vercel에서 New Project → 저장소 선택
3. Framework: Vite 자동 감지 / Build: `npm run build` / Output: `dist`
4. Deploy

**방법 B — CLI**
```bash
npm i -g vercel
vercel        # 미리보기 배포
vercel --prod # 운영 배포
```

배포 후 모바일 Chrome에서 주소를 열고 **홈 화면에 추가**하면 앱처럼 사용할 수 있습니다.

---

## ⚠️ 웹 알림의 현실적 한계 (중요)

무서버 웹 PWA는 **앱이 완전히 닫혀 있을 때 정확한 시각(예: 13:30)의 알림을 보장하지 못합니다.**
브라우저가 서비스워커를 종료시키고 `setTimeout`이 유지되지 않기 때문입니다. 이 앱은 최선의 방식으로
다음을 제공합니다.

- 앱이 열려 있는 동안 각 질문 시간에 **서비스워커 알림**을 발생(탭이 백그라운드여도 동작)
- 지원 브라우저(Chrome/Android)에서 **Periodic Background Sync** 로 백그라운드 best-effort 알림
- 홈 화면에서 **지난 시간의 미답변 질문을 강조**(⏰)하여 놓친 기록을 바로 보이게 함

**정확한 시각의 알림이 꼭 필요하면 → 아래 "안드로이드 앱(Capacitor)" 빌드를 쓰세요.** 같은 코드를
네이티브로 감싸 OS 알람으로 등록하므로, 앱이 닫혀 있어도/재부팅 후에도 정시에 알림이 옵니다.

---

## 안드로이드 앱(Capacitor)으로 빌드 — 알림 확실히 받기

웹 코드를 그대로 네이티브 셸로 감싸 **OS 로컬 알림**(`@capacitor/local-notifications`)을 사용합니다.
앱이 닫혀 있어도/재부팅 후에도 매일 정시에 알림이 옵니다. (웹 버전은 그대로 유지됨)

**사전 준비**
- [Android Studio](https://developer.android.com/studio) 최신 버전(내장 JDK 포함)
- 휴대폰 USB 디버깅 켜기(개발자 옵션) — 또는 빌드한 APK를 직접 설치

**빌드/실행**
```bash
npm run build            # 웹 빌드(dist/)
npx cap sync android     # 네이티브로 복사  (= npm run cap:sync)
npx cap open android     # Android Studio 열기  (= npm run android)
# Android Studio에서 ▶ Run (연결된 폰/에뮬레이터) 또는
# Build ▸ Build Bundle(s)/APK(s) ▸ Build APK(s) 로 APK 생성 후 폰에 설치
```
웹 코드를 수정했다면 다시 `npm run cap:sync` 후 빌드하세요.

**첫 실행 시**
1. 앱이 알림 권한을 요청합니다 → 허용
2. **배터리 최적화 제외**를 권장합니다(특히 삼성·샤오미): 설정 ▸ 앱 ▸ *자동 조종 모드 차단* ▸
   배터리 ▸ *제한 없음/최적화 안 함*. 이렇게 해야 백그라운드 알림이 지연 없이 옵니다.
3. 설정 화면의 **테스트 알림 보내기**로 동작을 확인할 수 있습니다.

**알림 동작**
- 각 활성 질문 시간마다 매일 반복(`schedule.on`, `allowWhileIdle`)
- 알림을 탭하면 해당 질문 답변 화면으로 이동
- 질문 시간/활성 변경 시 자동으로 재등록, 기기 재부팅 후에도 복원

**참고**
- 정확한 알람을 위해 `USE_EXACT_ALARM`/`SCHEDULE_EXACT_ALARM` 권한을 선언했습니다
  (`android/app/src/main/AndroidManifest.xml`). 리마인더 앱은 Play 정책상 허용 대상입니다.
  사이드로드(직접 설치)만 한다면 정책과 무관합니다.
- 앱 아이콘은 Capacitor 기본값입니다. 바꾸려면 `android/app/src/main/res/mipmap-*`를 교체하거나
  `@capacitor/assets`를 사용하세요. (`appId`/이름은 [capacitor.config.ts](capacitor.config.ts))

---

## 화면

- **홈** — 오늘의 질문 카드(상태별 색), 오늘 요약(완료율·평균 에너지·감정·방향성)
- **기록하기/수정** — 답변·감정·에너지·방향성·회피유형·태그·다음 행동, 미저장 이탈 시 확인
- **기록** — 날짜별 목록, 검색·감정·질문 필터, 카드 탭 시 수정
- **통계** — 7/30일 완료율, 에너지 추이, 감정·회피·방향성 빈도, 질문별 평균, 태그, ‘살아있음/죽어있음’
- **내보내기** — Markdown/JSON/CSV, 기간 선택, **AI 상담용 프롬프트 생성/복사**
- **설정** — 알림 권한/토글/테스트, 질문 추가·수정·삭제·활성화·시간변경, 기본 질문 복원, 기록 삭제

---

## 데이터 모델

IndexedDB의 두 object store(논리적으로 SQLite 테이블과 동일).

- `questions`: `id, time, text, enabled, sortOrder, createdAt, updatedAt`
- `entries`: `id, questionId, date, scheduledTime, answeredAt, answerText, emotion?,
  energyScore?, direction?, avoidanceType?, actionText?, tags(string[]), createdAt, updatedAt`

내보낸 CSV는 Excel 호환을 위해 **UTF-8 BOM**을 포함합니다.

---

## 프로젝트 구조

```text
src/
  app/App.tsx              # 라우팅 + 초기화 + 알림 클릭 처리
  main.tsx                 # 진입점 + 서비스워커 등록
  sw.ts                    # 커스텀 서비스워커(precache + notificationclick)
  screens/                 # Home/Entry/History/Stats/Settings/Export
  components/              # QuestionCard, EmotionSelector, EnergySelector ...
  db/                      # database, migrations, questionRepository, entryRepository, seed
  services/                # notificationService, exportService, statsService
  store/useAppStore.ts     # Zustand
  types/index.ts
  utils/                   # date, id, constants
  styles/                  # theme, global.css
public/icons/              # 아이콘(svg + 생성된 png)
```

---

## 완료 기준 대비

첫 실행 시 기본 질문 6개 표시 · 답변 저장/수정/삭제 · 오늘 완료 표시 · 날짜별 기록 조회 ·
감정/에너지/방향성 통계 · Markdown/JSON/CSV 내보내기 · AI 상담용 프롬프트 · 로컬 저장(서버 없음) ·
질문 시간/활성 변경 시 알림 재등록 — 모두 구현되어 있습니다. (네이티브 대비 알림 한계는 위 참고.)

이 앱은 정신건강 진단 도구가 아니며, 자기 관찰·행동 기록·회피 패턴 파악·정체성 방향 점검을 돕는
개인 기록 도구입니다.
