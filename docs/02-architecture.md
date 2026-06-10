# 02. 소프트웨어 구조

## 1. 계층 구조 (Layered Architecture)

의존 방향은 **항상 아래로만** 흐른다. 역방향 import는 금지.

```mermaid
flowchart TD
    subgraph L1["프레젠테이션"]
        SCREENS["screens/ (6개 화면)"]
        COMP["components/ (재사용 UI)"]
    end
    subgraph L2["상태"]
        STORE["store/useAppStore.ts (Zustand)"]
    end
    subgraph L3["도메인 서비스"]
        NOTIF["services/notificationService.ts"]
        EXPORT["services/exportService.ts"]
        STATS["services/statsService.ts (순수 함수)"]
    end
    subgraph L4["데이터 접근"]
        QREPO["db/questionRepository.ts"]
        EREPO["db/entryRepository.ts"]
        SEED["db/seed.ts"]
    end
    subgraph L5["인프라"]
        DB["db/database.ts + migrations.ts"]
        IDB[("IndexedDB")]
        CAP["Capacitor LocalNotifications"]
        SW["src/sw.ts 서비스워커"]
    end
    UTIL["utils/ + types/ + styles/ (전 계층에서 사용)"]

    SCREENS --> COMP
    SCREENS --> STORE
    SCREENS --> STATS
    SCREENS --> EXPORT
    SCREENS -->|"읽기 전용 조회"| EREPO
    STORE --> QREPO
    STORE --> EREPO
    STORE --> SEED
    STORE --> NOTIF
    SEED --> QREPO
    QREPO --> DB
    EREPO --> DB
    DB --> IDB
    NOTIF --> CAP
    NOTIF --> SW
```

### 계층별 규칙

| 계층 | 역할 | 하면 안 되는 것 |
| --- | --- | --- |
| `screens/` | 화면 조립, 로컬 UI 상태(useState), 사용자 입력 검증 | DB 직접 쓰기, 알림 API 호출, 통계 계산 로직 |
| `components/` | 표시 전용(presentational). props in → JSX out | 스토어/DB/서비스 import |
| `store/` | 앱 전역 상태 + 쓰기 경로의 단일 진입점. 모든 **변경**(저장/삭제/질문 CRUD)은 여기를 거침 | UI 관심사 |
| `services/` | 부수효과(알림, 파일 공유)와 순수 계산(통계, 포맷 변환) | React/스토어 의존 |
| `db/` | Repository 패턴. IndexedDB를 아는 유일한 곳 | 비즈니스 로직 |

> **예외 하나**: History/Stats/Export 화면은 `entryRepository`의 **읽기 함수**를 직접 호출한다
> (전체/기간 조회는 화면 전용 데이터라 스토어에 올릴 필요가 없음). 쓰기는 예외 없이 스토어 경유.

## 2. 클래스 다이어그램 (핵심 모듈)

```mermaid
classDiagram
    direction LR

    class useAppStore {
        +questions: Question[]
        +todayDate: string
        +todayEntries: Entry[]
        +notifPermission: NotificationPermissionState
        +notifEnabled: boolean
        +init() Promise
        +refreshToday() Promise
        +saveEntry(input, id?) Promise~Entry~
        +removeEntry(id) Promise
        +addQuestion(input) Promise
        +editQuestion(id, patch) Promise
        +deleteQuestion(id) Promise
        +toggleQuestion(id, enabled) Promise
        +restoreDefaults() Promise
        +clearAllEntries() Promise
        +requestNotifPermission() Promise
        +setNotifEnabled(enabled) Promise
    }

    class questionRepository {
        +getAllQuestions() Promise~Question[]~
        +getEnabledQuestions() Promise~Question[]~
        +createQuestion(input) Promise~Question~
        +updateQuestion(id, patch) Promise~Question~
        +deleteQuestion(id) Promise
        +bulkInsertQuestions(qs) Promise
        +clearQuestions() Promise
    }

    class entryRepository {
        +getEntriesByDate(date) Promise~Entry[]~
        +getEntryByDateAndQuestion(date, qId) Promise~Entry?~
        +getAllEntries() Promise~Entry[]~
        +getEntriesInRange(start, end) Promise~Entry[]~
        +createEntry(input) Promise~Entry~
        +updateEntry(id, patch) Promise~Entry~
        +deleteEntry(id) Promise
        +clearEntries() Promise
    }

    class notificationService {
        <<platform-branched>>
        +isSupported() boolean
        +getPermissionState() state
        +refreshPermissionState() Promise~state~
        +requestPermission() Promise~state~
        +scheduleAll(questions) Promise
        +cancelAll() Promise
        +showTestNotification() Promise
        +onNotificationTap(cb) unsubscribe
    }

    class statsService {
        <<pure functions>>
        +todaySummary(entries, questions) TodaySummary
        +completionStats(entries, n, dates) CompletionStat[]
        +energyTrend(entries, dates) EnergyTrendPoint[]
        +emotionFrequency(entries) FrequencyItem[]
        +avoidanceFrequency(entries) FrequencyItem[]
        +directionRatio(entries) DirectionRatio
        +perQuestionEnergy(entries, qs) QuestionEnergy[]
        +topTags(entries, limit) FrequencyItem[]
        +aliveEntries(entries) Entry[]
        +deadEntries(entries) Entry[]
    }

    class exportService {
        +exportEntriesToMarkdown(entries, qs) string
        +exportEntriesToJson(entries, qs) string
        +exportEntriesToCsv(entries, qs) string
        +generateAiCoachingPrompt(entries, qs) string
        +saveAndShareFile(content, name, mime) Promise
        +copyToClipboard(text) Promise~boolean~
    }

    class database {
        +getDB() Promise~IDBPDatabase~
        +closeDB() Promise
    }

    useAppStore --> questionRepository
    useAppStore --> entryRepository
    useAppStore --> notificationService
    questionRepository --> database
    entryRepository --> database
```

`notificationService` 내부 분기 구조:

```mermaid
flowchart TD
    NS["notificationService — 공통 API<br/>scheduleAll / cancelAll / requestPermission / onNotificationTap"]
    NS -->|"Capacitor.isNativePlatform() == true"| NATIVE["네이티브 백엔드<br/>· Capacitor LocalNotifications<br/>· 매일 반복 OS 알람 — schedule.on + allowWhileIdle<br/>· 채널 apb-reminders, importance 5<br/>· questionToId — 질문 UUID를 안정적 int로 해시<br/>· 재부팅 후 자동 복원"]
    NS -->|"false (웹 PWA)"| WEB["웹 백엔드<br/>· setTimeout 체인 — 앱 살아있는 동안<br/>· SW registration.showNotification<br/>· Periodic Background Sync — best effort"]
```

## 3. 화면과 라우팅

```mermaid
flowchart TD
    ROOT["BrowserRouter (App.tsx)"]
    ROOT --> ENTRY["/entry/:questionId — EntryScreen (탭바 없음, 전체화면)"]
    ROOT --> TAB["TabLayout (BottomNav 포함)"]
    TAB --> HOME["/ — HomeScreen"]
    TAB --> HIST["/history — HistoryScreen"]
    TAB --> STATSC["/stats — StatsScreen"]
    TAB --> EXP["/export — ExportScreen"]
    TAB --> SET["/settings — SettingsScreen"]
    TAB --> FALL["* → / 리다이렉트"]
```

| 화면 | 핵심 책임 | 특이사항 |
| --- | --- | --- |
| HomeScreen | 오늘 질문 카드 + 요약(완료 n/6, 평균 에너지, 최다 감정, 방향성) | 카드 상태색: 완료=초록테두리, 시간 지남+미답변=경고, 비활성=흐림 |
| EntryScreen | 기록 작성/수정/삭제 | **모든 항목 선택 사항**, 빈 저장만 차단. 새 기록엔 "오늘은 건너뛰기". dirty면 이탈 확인 |
| HistoryScreen | 전체 기록, 날짜 그룹, 검색/질문/감정 필터 | 카드 탭 → `/entry/:id?date=...`로 과거 기록 수정 |
| StatsScreen | 7/30일 완료율, 14일 에너지 추이, 각종 빈도 | 차트는 CSS 막대 (ADR-6) |
| ExportScreen | 기간 선택 → MD/JSON/CSV 미리보기 → 공유/다운로드/복사 + AI 프롬프트 | CSV는 UTF-8 BOM 포함(Excel) |
| SettingsScreen | 질문 CRUD/시간/활성, 알림 권한·토글·테스트, 기본 복원, 전체 삭제 | 질문 변경 시 알림 자동 재등록 |

## 4. 폴더 맵

```text
auto-pilot-breaker/
├─ src/
│  ├─ main.tsx               # 진입점: SW 등록 + React mount
│  ├─ sw.ts                  # 커스텀 서비스워커 (precache, fetch 전략, notificationclick)
│  ├─ app/App.tsx            # 라우터, 초기화(init), 알림탭 리스너, 에러뷰
│  ├─ screens/               # 화면 6개 (위 표)
│  ├─ components/            # AppButton, Chip, QuestionCard, EmotionSelector,
│  │                         # EnergySelector, DirectionSelector, AvoidanceSelector,
│  │                         # TagInput, StatCard(+StatBar), BottomNav, PageHeader,
│  │                         # EmptyState, Loading
│  ├─ store/useAppStore.ts   # Zustand 단일 스토어
│  ├─ services/              # notification / export / stats
│  ├─ db/                    # database, migrations, 2개 repository, seed
│  ├─ types/index.ts         # 도메인 타입 전부 (Question, Entry, ...)
│  ├─ utils/                 # constants(테마색·기본질문·감정목록), date, id
│  └─ styles/                # theme.ts (디자인 토큰), global.css
├─ public/icons/             # PWA 아이콘 (icon.svg 원본 → npm run icons로 PNG 생성)
├─ android/                  # Capacitor 생성 네이티브 프로젝트 (gradle)
│  └─ app/src/main/AndroidManifest.xml   # 정확알람 권한 추가됨 (수동 편집)
├─ scripts/generate-icons.mjs
├─ docs/                     # ← 이 문서들
├─ vite.config.ts            # PWA manifest + injectManifest 설정
├─ capacitor.config.ts       # appId, appName, webDir=dist
├─ vercel.json               # SPA rewrite + sw.js 캐시 헤더
├─ run-app.bat               # PC에서 localhost로 실행 (dev/prod)
└─ build-apk.bat             # APK 빌드 (debug/release/install)
```

## 5. 스타일 시스템

- 디자인 토큰: `src/styles/theme.ts` (`COLORS`, radius, font, 4px spacing 스케일).
  팔레트 원본은 `utils/constants.ts`의 `COLORS` (background `#0F1115`, card `#1A1D24`,
  primary `#F5C542`, danger `#FF6B6B`, success `#6BCB77` 등). **하드코딩 색상 금지.**
- CSS 파일은 `global.css` 하나(리셋 + CSS 변수 + 애니메이션). 나머지는 인라인 스타일.
- 다크모드 단일 테마. 라이트모드 없음(의도적).
