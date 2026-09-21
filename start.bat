@echo off
setlocal

rem NOTE: keep this file ASCII-only. cmd.exe reads .bat in the OEM codepage and
rem seeks by byte offset on goto, so non-ASCII comments derail label jumps.

rem Second branch of this same file: a background copy that waits for the
rem server and then opens the browser.
if /i "%~1"=="--open" goto :open

title yt-content-builder

rem run from the folder this .bat lives in
cd /d "%~dp0"

where bun >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Bun not found in PATH. Install it: https://bun.sh
  pause
  exit /b 1
)

rem Port comes from config.json so it stays defined in one place, not two.
set "PORT="
for /f "usebackq delims=" %%p in (`bun -e "console.log(JSON.parse(await Bun.file('config.json').text()).port ?? 4321)" 2^>nul`) do set "PORT=%%p"
if not defined PORT set "PORT=4321"

rem The browser is opened by a background copy; the server keeps this window
rem and logs into it.
start "" /b cmd /c call "%~f0" --open %PORT%

rem Two processes now: the data server (apps/api) and the web app. The launcher
rem builds the data server when its sources changed, starts both in the right
rem order and prints the local and LAN addresses. Python services and Remotion
rem Studio are started by the data server on demand.
echo Starting: bun scripts/start.ts
bun scripts/start.ts
set "CODE=%ERRORLEVEL%"

if not "%CODE%"=="0" (
  echo.
  echo [ERROR] Server exited with code %CODE%
  pause
)
exit /b %CODE%

:open
set "URL=http://localhost:%~2/"

rem The first run bundles the UI, which is not instant: a browser opened right
rem away would show a connection error. So wait until the port answers.
where curl >nul 2>nul
if errorlevel 1 (
  rem No curl to probe with - just give the server a head start.
  ping -n 6 127.0.0.1 >nul
  goto :launch
)

for /l %%i in (1,1,150) do (
  curl -s -o nul -m 2 "%URL%" && goto :launch
  ping -n 2 127.0.0.1 >nul
)

rem Five minutes and still nothing - open anyway, so the user sees an error
rem page instead of silence.
:launch
start "" "%URL%"
exit /b 0
