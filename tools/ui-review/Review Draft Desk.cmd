@echo off
setlocal
pushd "%~dp0..\.."
node tools\ui-review\run.mjs
if errorlevel 1 (
  echo The review could not finish. See the message above and tools\ui-review\README.md.
  pause
) else (
  start "" "UI review\index.html"
)
popd
