@echo off
cd /d "%~dp0"
echo ===============================================
echo    UIMS - USAS Internship Management System
echo ===============================================
echo.
echo Starting the app...
echo When it says "Local: http://localhost:5173/",
echo open that link in your browser (Chrome/Edge).
echo.
echo To stop the app, click this window and press Ctrl+C.
echo ===============================================
echo.
call npm run dev
pause
