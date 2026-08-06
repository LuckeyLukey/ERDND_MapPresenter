@echo off
setlocal
cd /d "%~dp0"

title ERDND Map Presenter

where node.exe >nul 2>&1
if errorlevel 1 (
  echo.
  echo FEHLER: Node.js wurde nicht gefunden.
  echo Bitte installiere Node.js und starte dieses Skript danach erneut.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo.
  echo Abhaengigkeiten werden erstmals installiert ...
  call npm.cmd install
  if errorlevel 1 (
    echo.
    echo FEHLER: Die Installation ist fehlgeschlagen.
    pause
    exit /b 1
  )
)

echo.
echo ERDND Map Presenter wird gestartet ...
echo Der Browser oeffnet sich automatisch.
echo Zum Beenden dieses Fenster schliessen oder Strg+C druecken.
echo.

call npm.cmd run dev -- --open

if errorlevel 1 (
  echo.
  echo Der Map Presenter wurde mit einem Fehler beendet.
  pause
)
