@echo off
title JJ Plast Works ERP v3.2 - Chrome Mode
echo =================================================
echo   JJ PLAST WORKS - ID CARD and PVC ERP v3.2
echo =================================================
if not exist node_modules (
    echo Pehli baar packages install ho rahe hain... (internet ON rakhein)
    set ELECTRON_SKIP_BINARY_DOWNLOAD=1
    call npm install
    if errorlevel 1 (
        echo ERROR: npm install fail ho gaya. Node.js check karein.
        pause
        exit /b 1
    )
)
echo Browser me app khul raha hai (http://localhost:5173)...
start "" "http://localhost:5173"
echo Is window ko minimize rakhein, band mat karein!
call npm run dev
pause
