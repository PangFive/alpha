@echo off
title DexFlow — Terminal & Alpha (Rust)
set "PORT=3460"
echo Starting DexFlow All-in-One Terminal ^& Alpha at http://127.0.0.1:%PORT%/
start "" "http://127.0.0.1:%PORT%/"
"%~dp0target\x86_64-pc-windows-gnullvm\release\dex-server.exe" --port %PORT% --web-dir "%~dp0web\dist" --data-dir "%~dp0data"
pause
