@echo off
title JJ Plast Works ERP v3.2 - Build Windows EXE
echo =================================================
echo   Building Windows Setup Installer (.exe)...
echo =================================================
if not exist node_modules (
    echo Packages install ho rahe hain...
    call npm install
    if errorlevel 1 (
        echo ERROR: npm install fail ho gaya.
        pause
        exit /b 1
    )
)
call npm run electron:build
if errorlevel 1 (
    echo.
    echo ERROR: .exe build fail ho gaya. Upar wala error screenshot bhej dein.
    pause
    exit /b 1
)
echo.
echo SUCCESS! Installer 'release' folder me ban gaya hai.
explorer release
pause
