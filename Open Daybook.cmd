@echo off
setlocal
if not exist "%~dp0runtime\node.exe" (
  echo Extract the entire Daybook ZIP first, then open this file in the extracted folder.
  pause
  exit /b 1
)
"%~dp0runtime\node.exe" "%~dp0app\open.js" %1
if errorlevel 1 pause
