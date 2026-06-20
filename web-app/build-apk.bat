@echo off
chcp 65001 >nul
title 双图对比标记助手 APK 构建

echo ========================================
echo   双图对比标记助手 — APK 打包构建
echo   Dual Compare Annotator — Build APK
echo ========================================
echo.

REM Check prerequisites
echo [1/6] Checking prerequisites...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found. Please install Node.js first.
    pause & exit /b 1
)
echo   Node.js ✓

call npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] npm not found.
    pause & exit /b 1
)
echo   npm ✓

REM Install dependencies
echo.
echo [2/6] Installing dependencies...
call npm install -g @capacitor/cli @capacitor/core @capacitor/android
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install Capacitor CLI.
    pause & exit /b 1
)
echo   Capacitor CLI ✓

REM Init Capacitor if not exists
echo.
echo [3/6] Initializing Capacitor project...
if not exist "android\" (
    call npx cap init "双图对比标记助手" "com.dualcompare.annotator" --web-dir=.
    echo   Capacitor project initialized.
) else (
    echo   Capacitor project already exists.
)

REM Add Android platform
echo.
echo [4/6] Adding Android platform...
call npx cap add android
if %errorlevel% neq 0 (
    echo [ERROR] Failed to add Android platform.
    pause & exit /b 1
)
echo   Android platform ✓

REM Copy web assets
echo.
echo [5/6] Syncing web assets to Android project...
call npx cap sync android
if %errorlevel% neq 0 (
    echo [ERROR] Failed to sync assets.
    pause & exit /b 1
)
echo   Assets synced ✓

REM Build APK
echo.
echo [6/6] Building APK...
echo   Navigate to android/ folder and run:
echo.
echo   cd android
echo   gradlew assembleRelease
echo.
echo   The APK will be at: android\app\build\outputs\apk\release\app-release.apk
echo.
echo ========================================
echo   构建完成！请按提示生成最终 APK。
echo   Build complete! Follow above steps.
echo ========================================
echo.
echo To sign the APK for Google Play:
echo   1. Generate keystore: keytool -genkey -v -keystore release.keystore ^
echo      -alias dualcompare -keyalg RSA -keysize 2048 -validity 10000
echo   2. Place release.keystore in android/app/
echo   3. Set signing in android/app/build.gradle
echo.
echo Store listing metadata is in: .\store-listing\
pause
