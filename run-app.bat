@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
set "MODE=%~1"

REM =====================================================================
REM  내 생각대로 살기 - 로컬에서 실행해서 브라우저로 보기
REM
REM  사용법:
REM    run-app.bat          개발 서버 (빠름, 자동 새로고침)  http://localhost:5173
REM    run-app.bat prod     실제 빌드 미리보기 (PWA/서비스워커) http://localhost:4173
REM
REM  - 브라우저가 자동으로 열립니다. 안 열리면 위 주소를 직접 입력하세요.
REM  - 같은 와이파이의 휴대폰에서도 보려면 이 창에 표시되는 Network 주소로 접속.
REM  - 종료: 이 창에서 Ctrl+C 를 누르거나 창을 닫으세요.
REM  - Node.js 가 설치되어 있어야 합니다.
REM =====================================================================

where node >nul 2>nul
if errorlevel 1 (
  echo [오류] Node.js 가 설치되어 있지 않습니다. https://nodejs.org 에서 설치 후 다시 실행하세요.
  goto :fail
)

if not exist "node_modules" (
  echo [설치] 처음 실행이라 의존성을 설치합니다. 잠시만 기다려주세요...
  call npm install || goto :fail
)

if /i "%MODE%"=="prod" (
  echo.
  echo === 실제 빌드 미리보기 ^(http://localhost:4173^) ===
  call npm run build || goto :fail
  echo.
  echo 브라우저가 열립니다. 종료하려면 Ctrl+C 또는 창 닫기.
  call npm run preview -- --open
  goto :end
)

echo.
echo === 개발 서버 시작 ^(http://localhost:5173^) ===
echo 코드를 수정하면 자동으로 새로고침됩니다.
echo 종료하려면 이 창에서 Ctrl+C 또는 창을 닫으세요.
echo.
call npm run dev -- --open

:end
endlocal
exit /b 0

:fail
echo.
echo *** 실행 실패 - 위 로그를 확인하세요 ***
echo.
pause
endlocal
exit /b 1
