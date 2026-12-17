@echo off
setlocal
title ResumeCraft
set "ROOT=%~dp0"
set "MVN=C:\Users\hp\Documents\Trae-CN\temp_20261217_01\.tools\apache-maven-3.9.9\bin\mvn.cmd"

echo ==========================================================
echo   ResumeCraft - starting backend and frontend
echo ==========================================================
echo.

if not exist "%MVN%" (
  echo [ERROR] Maven was not found at:
  echo   %MVN%
  echo Open start.cmd and fix the MVN path, then try again.
  echo.
  pause
  exit /b 1
)

echo [1/3] Starting backend API  (http://localhost:8080) ...
start "ResumeCraft API" cmd /k "cd /d %ROOT%backend && %MVN% spring-boot:run"

echo [2/3] Starting frontend     (http://localhost:5173) ...
start "ResumeCraft Web" cmd /k "cd /d %ROOT%frontend && npm run dev"

echo [3/3] Waiting for the API to be ready, then opening your browser ...
powershell -NoProfile -Command "for($i=0;$i -lt 120;$i++){ try{ Invoke-WebRequest -Uri 'http://localhost:8080/api/health' -UseBasicParsing -TimeoutSec 2 | Out-Null; exit 0 } catch { Start-Sleep -Seconds 1 } } exit 1"

if errorlevel 1 (
  echo.
  echo [WARNING] The API did not report healthy within 2 minutes.
  echo Check the "ResumeCraft API" window for errors.
) else (
  start "" http://localhost:5173
)

echo.
echo Two windows are now running: "ResumeCraft API" and "ResumeCraft Web".
echo To stop ResumeCraft, close those two windows (or press Ctrl+C in each).
echo.
pause
endlocal
