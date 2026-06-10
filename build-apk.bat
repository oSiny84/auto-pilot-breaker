@echo off
chcp 65001 >nul
setlocal enableextensions
REM =====================================================================
REM  Auto-Pilot Breaker - Android APK build (Windows)
REM
REM  Usage:
REM    build-apk.bat            build a debug APK (sideload-ready)
REM    build-apk.bat install    build debug APK and install via adb
REM    build-apk.bat release    build an unsigned release APK
REM
REM  Requires: Node.js + Android Studio (Android SDK + bundled JDK 21)
REM =====================================================================
cd /d "%~dp0"
set "MODE=%~1"

echo.
echo [1/4] Web build (vite)...
call npm run build || goto :fail

echo.
echo [2/4] Capacitor sync (web -^> android)...
call npx cap sync android || goto :fail

REM --- locate Android SDK ---
set "SDK_DIR="
if defined ANDROID_HOME set "SDK_DIR=%ANDROID_HOME%"
if not defined SDK_DIR if defined ANDROID_SDK_ROOT set "SDK_DIR=%ANDROID_SDK_ROOT%"
if not defined SDK_DIR if exist "%LOCALAPPDATA%\Android\Sdk" set "SDK_DIR=%LOCALAPPDATA%\Android\Sdk"
if not defined SDK_DIR (
  echo [ERROR] Android SDK not found.
  echo         Android Studio 설치 후 다시 실행하거나 ANDROID_HOME 환경변수를 설정하세요.
  goto :fail
)
echo        SDK = %SDK_DIR%
> "android\local.properties" echo sdk.dir=%SDK_DIR:\=\\%

REM --- locate JDK (fallback to Android Studio bundled JBR) ---
if not defined JAVA_HOME if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=%ProgramFiles%\Android\Android Studio\jbr"
if defined JAVA_HOME (
  echo        JDK = %JAVA_HOME%
) else (
  echo [WARN] JAVA_HOME 미설정. PATH의 java로 시도합니다 ^(실패 시 Android Studio 설치 필요^).
)

REM --- pick gradle task ---
set "TASK=assembleDebug"
set "APK=android\app\build\outputs\apk\debug\app-debug.apk"
if /i "%MODE%"=="release" (
  set "TASK=assembleRelease"
  set "APK=android\app\build\outputs\apk\release\app-release-unsigned.apk"
)

echo.
echo [3/4] Gradle %TASK% ...
echo        ^(최초 1회는 Gradle/의존성 다운로드로 수 분 걸릴 수 있어요^)
pushd android
call gradlew.bat %TASK%
set "RC=%errorlevel%"
popd
if not "%RC%"=="0" goto :fail

if not exist "%APK%" (
  echo [ERROR] APK not found: %APK%
  goto :fail
)
copy /y "%APK%" "auto-pilot-breaker.apk" >nul

echo.
echo [4/4] APK 생성 완료
echo        파일: %CD%\auto-pilot-breaker.apk
echo        원본: %APK%

if /i "%MODE%"=="install" (
  echo.
  echo  연결된 기기에 설치 중 ^(adb^)...
  "%SDK_DIR%\platform-tools\adb.exe" install -r "auto-pilot-breaker.apk"
)

echo.
echo  휴대폰으로 auto-pilot-breaker.apk 를 옮겨 설치하면 됩니다.
echo.
pause
endlocal
exit /b 0

:fail
echo.
echo  *** BUILD FAILED - 위 로그를 확인하세요 ***
echo.
pause
endlocal
exit /b 1
