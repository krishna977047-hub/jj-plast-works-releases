@echo off
title JJ Plast Works ERP v3.2 - Desktop App
echo =================================================
echo   JJ PLAST WORKS - DESKTOP ERP LAUNCHER v3.2
echo =================================================
if not exist node_modules (
    echo Pehli baar packages install ho rahe hain... (2-3 min lagenge)
    call npm install
    if errorlevel 1 (
        echo ERROR: npm install fail ho gaya.
        pause
        exit /b 1
    )
)
echo Starting Electron Desktop App...
call npm run electron:dev
pause
