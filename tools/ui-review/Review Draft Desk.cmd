@echo off
setlocal
pushd "%~dp0..\.."
node tools\ui-review\run.mjs
if errorlevel 1 (
  echo Check "UI review\run-log.txt" for lines beginning with !! and the browser output.
  if exist "UI review\index.html" start "" "UI review\index.html"
  pause
) else (
  start "" "UI review\index.html"
)
popd
