# 03. 데이터 모델

## 1. ERD

저장소는 IndexedDB지만 논리 모델은 관계형 2테이블이다 (ADR-2).

```mermaid
erDiagram
    QUESTIONS ||--o{ ENTRIES : "questionId로 참조"

    QUESTIONS {
        string id PK "UUID (crypto.randomUUID)"
        string time "알림 시각 HH:mm (24h)"
        string text "질문 본문"
        boolean enabled "활성 여부 (비활성=알림 없음, 홈에서 숨김)"
        number sortOrder "정렬 순서 (인덱스 있음)"
        string createdAt "ISO timestamp"
        string updatedAt "ISO timestamp"
    }

    ENTRIES {
        string id PK "UUID"
        string questionId FK "질문 참조 (질문 삭제돼도 entry는 남음)"
        string date "기록 귀속 날짜 yyyy-MM-dd (인덱스)"
        string scheduledTime "답변 당시 질문의 예정 시각 HH:mm"
        string answeredAt "실제 답변 ISO timestamp"
        string answerText "자유 답변 (빈 문자열 가능)"
        string emotion "감정 (optional)"
        number energyScore "1~5 (optional)"
        string direction "WANTED_LIFE | HATED_LIFE | UNKNOWN (optional)"
        string avoidanceType "회피 유형 (optional)"
        string actionText "다음 행동 (optional)"
        string_array tags "태그 배열 (IDB에 배열 그대로 저장)"
        string createdAt "ISO"
        string updatedAt "ISO"
    }
```

### 모델링 핵심 규칙

1. **하루 1질문 = 최대 1기록.** 유일성은 `(date, questionId)` 복합 인덱스 조회로 보장한다
   — EntryScreen이 진입 시 `getEntryByDateAndQuestion()`으로 기존 기록을 찾아
   있으면 *수정 모드*, 없으면 *생성 모드*가 된다. (DB 레벨 unique 제약은 아님)
2. **모든 기록 필드는 선택 사항** (ADR-5). 소비하는 쪽(통계/내보내기)은 항상
   부재를 처리한다. `undefined`로 저장하지, `null`/빈문자열로 정규화하지 않는다
   (단 `answerText`는 빈 문자열, `tags`는 빈 배열이 기본값).
3. **질문이 삭제되어도 기록은 남는다** (FK 강제 없음). 표시 시 질문을 못 찾으면
   `"(삭제된 질문)"`으로 렌더링한다 (`exportService.questionTextFor` 참고).
4. `scheduledTime`을 entry에 **복사 저장**하는 이유: 사용자가 나중에 질문 시간을
   바꿔도 과거 기록의 시각 표기가 변하지 않게 하기 위함 (이력 보존).
5. `date`는 로컬 타임존 기준 `yyyy-MM-dd` (date-fns `format`). UTC 변환하지 말 것 —
   "오늘"의 경계는 사용자 로컬 자정이다.

## 2. IndexedDB 물리 스키마

DB 이름 `auto-pilot-breaker`, 현재 버전 **1** (`utils/constants.ts`의 `DB_NAME`, `DB_VERSION`).

| Object Store | keyPath | 인덱스 | 용도 |
| --- | --- | --- | --- |
| `questions` | `id` | `by-sortOrder` → `sortOrder` | 정렬된 질문 목록 |
| `entries` | `id` | `by-date` → `date` | 특정 날짜/기간 조회 (`IDBKeyRange.bound`) |
| | | `by-questionId` → `questionId` | 질문별 조회 (질문별 평균 에너지 등) |
| | | `by-date-question` → `[date, questionId]` | "오늘 이 질문에 답했나" 단건 조회 |

타입 안전성: `db/database.ts`의 `ApbDB extends DBSchema` 인터페이스가 스토어/인덱스
구조를 TypeScript로 강제한다. 스키마를 바꾸면 이 인터페이스도 같이 바꿔야 컴파일된다.

## 3. 마이그레이션 전략

IndexedDB는 **버전 업그레이드 트랜잭션** 안에서만 스키마 변경이 가능하다.
이 프로젝트의 패턴 (`db/migrations.ts`):

```ts
export function runMigrations(db, oldVersion, _newVersion) {
  if (oldVersion < 1) {
    // v1: 초기 스키마 (스토어 + 인덱스 생성)
  }
  // if (oldVersion < 2) { ... v2 변경분 ... }
}
```

새 마이그레이션 추가 절차:
1. `utils/constants.ts`의 `DB_VERSION`을 +1
2. `migrations.ts`에 `if (oldVersion < N)` 블록 추가 (기존 블록은 절대 수정 금지)
3. 스토어/인덱스 변경이면 `ApbDB` 인터페이스 동기화
4. 기존 레코드의 필드 추가는 마이그레이션에서 일괄 변환하거나, 읽기 시 기본값 처리 중 택일

> 주의: IndexedDB 업그레이드 콜백 안에서는 비동기 외부 작업(fetch 등)을 하면 안 된다.
> 트랜잭션이 자동 커밋되어 깨진다.

## 4. 초기 데이터 (Seed)

- 최초 실행 시 `seedDefaultQuestionsIfEmpty()` — `questions` 스토어가 **비어 있을 때만**
  기본 질문 6개 삽입 (`utils/constants.ts`의 `DEFAULT_QUESTIONS`).
- 설정 화면 "기본 질문 복원" = `restoreDefaultQuestions()` — 질문 전체 삭제 후 재시드.
  (기록은 건드리지 않음 → 삭제된 질문의 기록은 "(삭제된 질문)"으로 표시됨)

## 5. 도메인 어휘 (constants.ts에 정의된 닫힌 목록)

| 항목 | 값 |
| --- | --- |
| 감정 (12) | 분노, 불안, 무기력, 슬픔, 압박감, 귀찮음, 평온, 몰입, 성취감, 자유로움, 살아있음, 죽어있음 |
| 회피 유형 (8) | 어려운 일 / 불편한 대화 / 결정 / 감정 / 책임 / 휴식 / 자기 돌봄 회피, 기타 |
| 방향성 (3) | `WANTED_LIFE`(원하는 삶으로 가는 중) / `HATED_LIFE`(싫어하는 삶으로 가는 중) / `UNKNOWN`(잘 모르겠음) |
| 에너지 | 정수 1~5 (`ENERGY_MIN`/`ENERGY_MAX`) |

- 방향성은 **DB에 enum 코드로 저장**하고 표시할 때만 한국어 라벨로 변환
  (`DIRECTION_LABEL`, `DIRECTION_SHORT`). 새 표시 문구가 필요하면 라벨 맵에만 추가.
- "살아있음/죽어있음" 통계는 감정 일치 **또는** 답변 본문에 "살아있"/"죽어있" 포함 여부로 판정
  (`statsService.aliveEntries/deadEntries`).

## 6. 클라이언트 보조 저장 (localStorage)

| 키 | 내용 |
| --- | --- |
| `apb.notifications.enabled` | 알림 전체 on/off 토글 (기본 true) |
| `apb.notifications.schedule` | 활성 질문의 {id, time, text} 스냅샷 — 웹 SW가 참조할 수 있는 백업 |

> 핵심 데이터는 절대 localStorage에 넣지 않는다. 기록은 전부 IndexedDB.
