@echo off
setlocal
set "DAYBOOK_FOLDER=%~dp0"
if not exist "%DAYBOOK_FOLDER%Open Daybook.cmd" goto :incomplete
if not exist "%DAYBOOK_FOLDER%Daybook.ico" goto :incomplete
if not exist "%DAYBOOK_FOLDER%runtime\node.exe" goto :incomplete
powershell.exe -NoProfile -Command ^
  "$ErrorActionPreference = 'Stop';" ^
  "$folder = Get-Item -LiteralPath $env:DAYBOOK_FOLDER;" ^
  "$target = Join-Path $folder.FullName 'Open Daybook.cmd';" ^
  "$desktop = [Environment]::GetFolderPath('DesktopDirectory');" ^
  "$shell = New-Object -ComObject WScript.Shell;" ^
  "foreach ($name in 'Daybook', 'Daybook (public edition)') {" ^
  "  $file = Join-Path $desktop ($name + '.lnk');" ^
  "  $link = $shell.CreateShortcut($file);" ^
  "  if ((Test-Path -LiteralPath $file) -and $link.TargetPath -ne $target) { continue }" ^
  "  $link.TargetPath = $target; $link.WorkingDirectory = $folder.FullName;" ^
  "  $link.IconLocation = (Join-Path $folder.FullName 'Daybook.ico') + ',0';" ^
  "  $link.Description = 'Open Daybook'; $link.WindowStyle = 7; $link.Save();" ^
  "  Write-Host ('Desktop shortcut ready: ' + $name); exit 0" ^
  "}; throw 'Two other Daybook shortcuts already exist. Use Open Daybook.cmd in this folder.'"
if errorlevel 1 pause
exit /b %errorlevel%
:incomplete
echo Extract the entire ZIP before creating a Daybook desktop shortcut.
pause
exit /b 1
