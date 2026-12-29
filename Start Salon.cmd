@echo off
setlocal
cd /d "%~dp0"
if exist ".tools\node-v26.15.1-win-x64\node.exe" set "PATH=%CD%\.tools\node-v26.15.1-win-x64;%PATH%"
set "NEXT_TELEMETRY_DISABLED=1"
set "SALON_TEST="
where node >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 24 or newer before starting.
  pause
  exit /b 1
)
if not exist "node_modules\next\dist\bin\next" (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
if not exist ".next\BUILD_ID" (
  call npm.cmd run build
  if errorlevel 1 goto failed
)
echo Open http://127.0.0.1:3210/ in your browser. Keep this window open to use the salon.
node node_modules\next\dist\bin\next start -H 127.0.0.1 -p 3210
if errorlevel 1 goto failed
exit /b 0
:failed
echo If the website is already open, use http://127.0.0.1:3210/
pause
exit /b 1
