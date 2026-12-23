@echo off
title Jump Evolution - Every Jump Makes This Game Prettier
cd /d "%~dp0"
echo ======================================================
echo   Menjalankan Jump Evolution (Version 1 -> 20)...
echo   Buka di browser: http://127.0.0.1:8767
echo   Tekan Ctrl+C atau tutup jendela ini untuk berhenti.
echo ======================================================
start "" "http://127.0.0.1:8767"
python -m http.server 8767 --bind 127.0.0.1
pause
