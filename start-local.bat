@echo off
cd /d "%~dp0"
set "NODE_EXE=C:\Users\titto\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
echo Starting QA Agent Platform at http://localhost:3000
echo Keep this window open while using the app.
if not exist "%NODE_EXE%" (
  echo Node runtime was not found at:
  echo %NODE_EXE%
  echo Open Codex once more, then try this file again.
  pause
  exit /b 1
)
"%NODE_EXE%" src/server.js
pause
