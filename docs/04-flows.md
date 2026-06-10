# 04. 핵심 흐름 (시퀀스 다이어그램)

## 1. 앱 시작 + 첫 실행 시드

```mermaid
sequenceDiagram
    participant B as 브라우저/웹뷰
    participant M as main.tsx
    participant A as App.tsx (AppShell)
    participant S as useAppStore
    participant SE as db/seed.ts
    participant QR as questionRepository
    participant ER as entryRepository
    participant N as notificationService

    B->>M: 페이지 로드
    M->>M: registerSW() — 서비스워커 등록
    M->>A: React mount
    A->>S: init()
    S->>SE: seedDefaultQuestionsIfEmpty()
    SE->>QR: countQuestions()
    alt 질문 0개 (최초 실행)
        SE->>QR: bulkInsertQuestions(기본 6개)
    end
    S->>QR: getAllQuestions()
    S->>ER: getEntriesByDate(오늘)
    S-->>A: initialized=true → 화면 렌더
    S--)N: refreshPermissionState() (비동기, 네이티브 권한 동기화)
    S--)N: scheduleAll(questions) (비동기, UI 비차단)
```

초기화 실패 시(`error` 세트) ErrorView가 "다시 시도" 버튼과 함께 표시된다.

## 2. 알림 스케줄링 — 플랫폼 분기

`scheduleAll()`은 **멱등**이다: 항상 기존 등록을 전부 취소하고 다시 등록한다.
질문 시간/활성 변경, 알림 토글, 앱 시작 — 어느 경로든 같은 함수를 부른다.

```mermaid
sequenceDiagram
    participant ST as useAppStore
    participant N as notificationService
    participant CAP as Capacitor LocalNotifications (네이티브)
    participant SWR as ServiceWorker (웹)

    ST->>N: scheduleAll(questions)
    alt Capacitor.isNativePlatform() — 안드로이드 앱
        N->>CAP: getPending() → cancel(전부)
        N->>CAP: checkPermissions()
        opt granted && 토글 on
            N->>CAP: createChannel('apb-reminders', importance 5)
            N->>CAP: schedule([질문별 알림])
            Note over CAP: schedule.on = {hour, minute} → 매일 반복<br/>allowWhileIdle → Doze에서도 발화<br/>id = questionToId(uuid 해시)<br/>extra = {questionId, scheduledTime}
            Note over CAP: 앱 프로세스가 죽어도 OS가 발화.<br/>재부팅 시 plugin의 BOOT_COMPLETED 리시버가 복원
        end
    else 웹 PWA
        N->>N: 기존 setTimeout 전부 clear
        opt granted && 토글 on
            loop 활성 질문마다
                N->>N: setTimeout(다음 발화 시각까지 ms)
                Note over N: 발화 시 SW.showNotification 후<br/>다음 날로 재-arm (체인)
            end
            N->>SWR: periodicSync.register('apb-reminders') (지원 시)
        end
        Note over N: ⚠️ 탭/앱이 완전히 닫히면 타이머 소멸.<br/>웹은 best-effort — 보장은 네이티브만 (ADR-3)
    end
```

## 3. 알림 탭 → 기록 화면 이동

```mermaid
sequenceDiagram
    actor U as 사용자
    participant OS as Android OS / 브라우저
    participant SW as sw.ts (웹 전용)
    participant L as NotificationListener (App.tsx)
    participant R as react-router

    U->>OS: 알림 탭
    alt 네이티브 (안드로이드 앱)
        OS->>L: localNotificationActionPerformed 이벤트
        Note over L: notificationService.onNotificationTap()가 구독<br/>extra.questionId 추출
        L->>R: navigate(/entry/:questionId?source=notification)
    else 웹 PWA
        OS->>SW: notificationclick 이벤트
        SW->>SW: 열린 창 matchAll()
        alt 앱 창이 이미 있음
            SW->>L: client.postMessage({type:'notification-click', questionId})
            L->>R: navigate(/entry/:questionId)
        else 창 없음
            SW->>OS: openWindow('/entry/:id?source=notification')
        end
    end
```

## 4. 기록 작성/수정/건너뛰기 (EntryScreen)

```mermaid
sequenceDiagram
    actor U as 사용자
    participant E as EntryScreen
    participant ER as entryRepository
    participant ST as useAppStore

    U->>E: /entry/:questionId 진입 (date 쿼리 없으면 오늘)
    E->>ER: getEntryByDateAndQuestion(date, questionId)
    alt 기존 기록 있음 → 수정 모드
        ER-->>E: entry → 폼에 채움 (저장 버튼 = "수정 저장", 삭제 🗑 표시)
    else 없음 → 생성 모드
        ER-->>E: undefined (하단에 "오늘은 건너뛰기" 표시)
    end

    U->>E: 항목 입력 (모두 선택 사항) → dirty=true

    alt 저장
        U->>E: 저장하기
        E->>E: 검증: 한 가지라도 입력했는가? (전부 비면 alert 후 중단)
        E->>ST: saveEntry(input, existing?.id)
        ST->>ER: createEntry | updateEntry
        ST->>ST: refreshToday() (오늘 기록이면 홈 상태 갱신)
        E->>E: navigate('/') — 홈 복귀
    else 건너뛰기 / 닫기(✕)
        U->>E: 오늘은 건너뛰기
        opt dirty == true
            E->>U: confirm("저장하지 않은 내용이 있습니다...")
        end
        E->>E: navigate('/') — 아무것도 저장 안 함
    else 삭제 (수정 모드만)
        U->>E: 🗑 → confirm
        E->>ST: removeEntry(id)
        E->>E: navigate('/')
    end
```

추가 보호장치: `beforeunload` 리스너 — dirty 상태에서 브라우저 새로고침/닫기 시 경고.

## 5. 내보내기 / AI 프롬프트 (ExportScreen)

```mermaid
sequenceDiagram
    actor U as 사용자
    participant X as ExportScreen
    participant ER as entryRepository
    participant EX as exportService

    U->>X: 기간 선택 (오늘/7일/30일/전체/직접)
    X->>ER: getEntriesInRange(start, end)
    ER-->>X: entries
    X->>EX: exportEntriesTo{Markdown|Json|Csv}(entries, questions)
    EX-->>X: 문자열 → 미리보기 표시 (4000자 초과 시 절단 표시)

    alt 파일 내보내기/공유
        U->>X: "MARKDOWN 내보내기 / 공유"
        X->>EX: saveAndShareFile(content, filename, mime)
        alt Web Share API + 파일 공유 지원 (주로 모바일)
            EX->>EX: navigator.share({files}) — 공유 시트
            Note over EX: 사용자가 취소(AbortError)하면 그대로 종료
        else 미지원 (데스크톱 등)
            EX->>EX: Blob → <a download> 클릭 — 다운로드
        end
    else AI 상담용 프롬프트
        U->>X: "AI 상담용 프롬프트 생성"
        X->>EX: generateAiCoachingPrompt(entries, questions)
        Note over EX: 고정 코칭 프롬프트(AI_COACHING_PROMPT)<br/>+ '---' + Markdown 전체 기록
    end
```

포맷 규칙:
- **Markdown**: `# 내 생각대로 살기 기록` → `## 요약`(총 답변/평균 에너지/최다 감정·회피/방향성 횟수)
  → `## 날짜별 기록` → `### yyyy-MM-dd` → `#### HH:mm` 질문/답변/메타. 비어 있는 필드는 줄 자체를 생략.
- **CSV**: 첫 글자에 UTF-8 BOM(`﻿`) — Excel 한글 인코딩 자동 인식용. CRLF 개행,
  쉼표/따옴표/개행 포함 셀은 RFC4180 방식 이스케이프.
- **JSON**: `{app, exportedAt, period, count, questions, entries}` — 백업/복원 후보 포맷.

## 6. 통계 계산 (StatsScreen)

흐름은 단순하다: `getAllEntries()` → `statsService`의 순수 함수들 → 렌더.
규칙만 기억하면 된다:

| 통계 | 규칙 |
| --- | --- |
| 완료율 | 날짜별 `min(답변한 질문 수, 활성 질문 수) / 활성 질문 수`. 기간 완료율은 합산 후 나눔 |
| 평균 에너지 | `energyScore`가 **있는** 기록만으로 평균 (소수 1자리 반올림) |
| 감정/회피 빈도 | 해당 필드가 있는 기록만 count, 내림차순 |
| 방향성 비율 | `direction` 있는 기록만 count (`DirectionRatio.total`이 분모) |
| 에너지 추이 | 최근 14일, 날짜별 평균. 기록 없는 날은 `average: null` (차트에서 회색 스텁) |

> ⚠️ 완료율의 분모는 **현재** 활성 질문 수다. 과거에 질문 수가 달랐다면 과거 완료율이
> 왜곡될 수 있다 — 알려진 한계 (개선하려면 질문 활성 이력 테이블 필요).
