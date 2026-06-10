# 개발 문서 (docs/)

**내 생각대로 살기** (Auto-Pilot Breaker) — 시간별 질문 기반 자기 관찰 앱의 개발자 문서입니다.
처음 합류한 개발자가 이 폴더만 읽고 전체 구조를 파악할 수 있도록 작성했습니다.

> 다이어그램은 전부 [Mermaid](https://mermaid.js.org/) 텍스트입니다.
> GitHub · VS Code(미리보기) · IntelliJ에서 자동으로 그림으로 렌더링됩니다.

## 읽는 순서

| 문서 | 내용 | 이런 질문에 답함 |
| --- | --- | --- |
| [01-overview.md](01-overview.md) | 프로젝트 목적, 기술 스택, **아키텍처 의사결정 기록(ADR)** | "왜 Expo가 아니라 Vite지?", "왜 SQLite가 아니라 IndexedDB지?" |
| [02-architecture.md](02-architecture.md) | 계층 구조, 모듈 의존 규칙, **컴포넌트/클래스 다이어그램**, 폴더 맵 | "코드가 어떻게 나뉘어 있지?", "어디를 고쳐야 하지?" |
| [03-data-model.md](03-data-model.md) | **ERD**, 타입 정의, IndexedDB 스키마/인덱스, 마이그레이션 전략 | "데이터가 어떻게 저장되지?", "스키마를 어떻게 바꾸지?" |
| [04-flows.md](04-flows.md) | 핵심 흐름 **시퀀스 다이어그램** (초기화/알림/저장/내보내기) | "알림 탭하면 무슨 일이 일어나지?" |
| [05-build-deploy.md](05-build-deploy.md) | 개발/빌드/APK/Vercel 배포, 알려진 함정 | "어떻게 실행하고 배포하지?" |

## 30초 요약

- **하나의 웹 코드베이스**(Vite + React 18 + TypeScript strict)가 **두 가지로 배포**됨:
  1. **PWA** → Vercel (서버 없음)
  2. **안드로이드 APK** → Capacitor 네이티브 셸 (웹뷰 + 네이티브 로컬 알림)
- 데이터는 전부 **로컬 IndexedDB** (questions / entries 두 스토어). 서버·계정·네트워크 의존 없음.
- 알림은 **플랫폼 분기**: 네이티브에선 OS 알람(앱 꺼져도 정시 발화), 웹에선 best-effort(서비스워커 + 타이머).
- 계층: `screens → store(Zustand) → repositories → IndexedDB`, 부수효과·계산은 `services`로 분리.

```mermaid
flowchart LR
    subgraph one["하나의 코드베이스 (src/)"]
        APP["React App"]
    end
    APP -->|"npm run build → dist/"| PWA["PWA · Vercel 배포"]
    APP -->|"cap sync → android/"| APK["Android APK · Capacitor"]
```
