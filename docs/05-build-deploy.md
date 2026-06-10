# 05. 빌드 · 실행 · 배포

## 1. 빌드 파이프라인 전체 그림

```mermaid
flowchart LR
    SRC["src/ (TS + React)"] -->|"tsc --noEmit (타입체크)"| CHECK{통과?}
    CHECK -->|yes| VITE["vite build"]
    VITE --> DIST["dist/ (정적 번들 + sw.js + manifest)"]
    DIST -->|"Vercel 업로드"| WEB["🌐 PWA"]
    DIST -->|"npx cap sync android<br/>(dist → android/app/src/main/assets/public)"| ANDROID["android/ 네이티브 프로젝트"]
    ANDROID -->|"gradlew assembleDebug"| APK["📱 auto-pilot-breaker.apk"]
```

핵심: **웹이 원본이다.** 안드로이드 쪽 앱 동작을 바꾸는 유일한 방법은
"웹 수정 → build → cap sync → gradle" 순서. `android/` 안의 웹 자산을 직접 고치지 말 것
(sync 때 덮어써짐).

## 2. 명령어 / 배치 파일

| 하고 싶은 것 | 명령 |
| --- | --- |
| PC에서 보기 (개발, HMR) | `run-app.bat` 또는 `npm run dev` → http://localhost:5173 |
| PC에서 보기 (실제 빌드/PWA 확인) | `run-app.bat prod` 또는 `npm run build && npm run preview` → :4173 |
| 타입체크만 | `npm run typecheck` |
| 프로덕션 빌드 | `npm run build` → `dist/` |
| 웹→안드로이드 동기화 | `npm run cap:sync` (= build + cap sync) |
| Android Studio 열기 | `npm run android` |
| **APK 빌드 (원클릭)** | `build-apk.bat` → 루트에 `auto-pilot-breaker.apk` |
| APK 빌드+폰 설치 | `build-apk.bat install` (USB 디버깅 필요) |
| 미서명 release APK | `build-apk.bat release` |
| 아이콘 PNG 재생성 | `npm run icons` (원본: `public/icons/icon.svg`, sharp 사용) |

## 3. 요구 환경

| 도구 | 버전/비고 |
| --- | --- |
| Node.js | 18+ (개발은 24에서 검증) |
| Android Studio | SDK + 내장 JDK 포함 설치. **JDK 21** 필요 (Capacitor 8 요구) |
| Android SDK | Platform 36 — 없으면 **gradle이 첫 빌드 때 자동 다운로드** (라이선스 동의돼 있을 때) |

`build-apk.bat`는 `JAVA_HOME` 미설정 시 Android Studio 내장 JBR을 자동 사용하고,
`android/local.properties`(sdk.dir)도 자동 생성한다. 이 파일과 `*.apk`는 gitignore 대상.

## 4. Vercel 배포 (웹)

`vercel.json`이 이미 구성돼 있다:
- SPA rewrite: 확장자 없는 모든 경로 → `index.html` (딥링크 `/entry/...` 새로고침 대응)
- `sw.js`에 `Cache-Control: max-age=0, must-revalidate` — 서비스워커 업데이트 즉시 반영

배포 방법: GitHub 연동(자동 감지: Vite / build `npm run build` / output `dist`)
또는 `npx vercel --prod`.

> PWA 설치·알림·서비스워커는 **HTTPS 필수** (localhost 제외). 폰 테스트는 Vercel URL이 가장 확실.

## 5. 안드로이드 세부 사항

### 권한 (AndroidManifest.xml — 수동 추가분)

| 권한 | 이유 |
| --- | --- |
| `USE_EXACT_ALARM` | Android 13+ 정시 알람 (리마인더 앱은 자동 부여 대상) |
| `SCHEDULE_EXACT_ALARM` (maxSdk 32) | Android 12 정시 알람 |
| `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK` | 플러그인 manifest에서 자동 병합 |

### 사용자 안내 필수 사항
설치 후 ① 알림 권한 허용, ② **배터리 최적화 제외**(설정 ▸ 앱 ▸ 배터리 ▸ 제한 없음 —
삼성/샤오미는 이걸 안 하면 알림이 지연될 수 있음), ③ 설정 화면 "테스트 알림"으로 확인.

### 식별자
- `appId = com.autopilotbreaker.app` — **변경 금지** (변경 시 기존 설치와 다른 앱 취급, 데이터 분리)
- 표시 이름 "내 생각대로 살기": `android/app/src/main/res/values/strings.xml` + `capacitor.config.ts`

### 스토어 출시 시 추가로 필요한 것 (현재 미완)
디버그 서명 APK는 사이드로드 전용이다. 플레이 스토어에는:
릴리즈 키스토어 생성 → `android/app/build.gradle` signingConfig → **AAB** 빌드
(`gradlew bundleRelease`) → 개인정보처리방침 URL → (신규 개인 계정) 비공개 테스트 12명·14일.

## 6. 알려진 함정 (실제로 겪은 것)

1. **dev 서버 실행 중 npm install 금지.** Vite가 의존성을 재최적화하면서 React 사본이
   2개가 되어 "Invalid hook call"이 나거나, HMR 리로드 신호가 유실돼 빈 화면이 된다.
   복구: dev 중지 → `node_modules/.vite` 삭제 → 재시작. (프로덕션 빌드는 무관)
2. **`android/app/src/main/assets/public`은 생성물.** 직접 수정해도 다음 `cap sync`에서
   사라진다. 항상 `src/`를 고칠 것.
3. **서비스워커 캐시.** 웹에서 변경이 안 보이면 강력 새로고침(Ctrl+Shift+R) 또는
   DevTools ▸ Application ▸ Service Workers ▸ Update. (배포본은 vercel.json 헤더로 해결됨)
4. **웹 알림은 보장이 아니다.** "웹에서 알림이 안 와요"는 버그가 아니라 플랫폼 한계
   (ADR-3). 정시 알림이 필요한 사용자는 APK를 쓰게 안내.
5. **Windows 한글 콘솔.** 배치 파일은 `chcp 65001`(UTF-8)을 먼저 실행한다. 새 배치를
   만들면 같은 처리를 할 것.

## 7. 검증 체크리스트 (수동 스모크 테스트)

코드 변경 후 최소 확인 항목:

- [ ] `npm run build` 통과 (타입 에러 0)
- [ ] 첫 실행(시크릿 창): 기본 질문 6개 + 홈 요약 0/6
- [ ] 기록 저장: 항목 1개만 채워도 저장됨 / 전부 비우면 저장 차단
- [ ] 새 기록에 "오늘은 건너뛰기" 표시, 기존 기록(수정)에는 미표시
- [ ] 저장 후 홈 카드가 ✓완료로 바뀌고 요약 갱신
- [ ] 기록/통계/내보내기 화면이 데이터 있음·없음 양쪽에서 렌더
- [ ] Markdown 내보내기 형식 (요약 + 날짜별, 빈 필드 줄 생략)
- [ ] (APK) 테스트 알림 발화 + 알림 탭 → 해당 질문 화면
