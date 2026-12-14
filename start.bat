@echo off
setlocal enabledelayedexpansion

REM Portable launcher for PhishGuard AI (Backend API + React Website + Chrome)
set "ROOT_DIR=%~dp0"
set "BACKEND_DIR=%ROOT_DIR%backend"
set "WEBSITE_DIR=%ROOT_DIR%website"
set "BACKEND_URL=http://127.0.0.1:5000/health"
set "FRONTEND_URL=http://127.0.0.1:5173"

echo ============================================
echo   PhishGuard AI - Portable Startup Launcher
echo ============================================
echo Project Root: %ROOT_DIR%

REM Ensure Node.js is on PATH if installed in default location
where npm >nul 2>&1
if errorlevel 1 (
    if exist "%ProgramFiles%\nodejs\npm.cmd" (
        set "PATH=%ProgramFiles%\nodejs;%PATH%"
    )
)

where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python was not found in PATH.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js / npm was not found in PATH.
    pause
    exit /b 1
)

if not exist "%BACKEND_DIR%\models\model.pkl" (
    echo [ERROR] Trained model not found at "%BACKEND_DIR%\models\model.pkl".
    echo Run "python train.py" inside the backend folder first.
    pause
    exit /b 1
)

if not exist "%BACKEND_DIR%\models\vectorizer.pkl" (
    echo [ERROR] Vectorizer not found at "%BACKEND_DIR%\models\vectorizer.pkl".
    echo Run "python train.py" inside the backend folder first.
    pause
    exit /b 1
)

if not exist "%WEBSITE_DIR%\node_modules" (
    echo [INFO] Installing website npm dependencies...
    pushd "%WEBSITE_DIR%"
    set "NODE_OPTIONS=--use-system-ca"
    call npm install
    popd
)

echo [1/3] Starting Flask Backend API on http://127.0.0.1:5000 ...
where waitress-serve >nul 2>&1
if %errorlevel%==0 (
    start "PhishGuard AI - Backend API" cmd /k "cd /d "%BACKEND_DIR%" && waitress-serve --host=127.0.0.1 --port=5000 --threads=4 app:app"
) else (
    start "PhishGuard AI - Backend API" cmd /k "cd /d "%BACKEND_DIR%" && python app.py"
)

echo [2/3] Starting React Website on %FRONTEND_URL% ...
start "PhishGuard AI - React Website" cmd /k "cd /d "%WEBSITE_DIR%" && npm run dev"

echo [3/3] Waiting for servers to become ready...
powershell -NoProfile -Command "$deadline = (Get-Date).AddSeconds(20); while ((Get-Date) -lt $deadline) { try { $r1 = Invoke-WebRequest -UseBasicParsing -Uri '%BACKEND_URL%' -TimeoutSec 2; $r2 = Invoke-WebRequest -UseBasicParsing -Uri '%FRONTEND_URL%' -TimeoutSec 2; if ($r1.StatusCode -eq 200 -and $r2.StatusCode -eq 200) { exit 0 } } catch {}; Start-Sleep -Milliseconds 500 }; exit 0"

set "CHROME_EXE="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_EXE if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_EXE if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%LocalAppData%\Google\Chrome\Application\chrome.exe"

if defined CHROME_EXE (
    echo Opening %FRONTEND_URL% in Google Chrome...
    start "" "%CHROME_EXE%" "%FRONTEND_URL%"
) else (
    echo Google Chrome not found in standard paths; opening default browser...
    start "" "%FRONTEND_URL%"
)

echo PhishGuard AI servers launched.
endlocal
