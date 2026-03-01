@echo off
title MasterBuilder - Consultant Access Tunnel
color 0A

echo.
echo  ==========================================
echo   MASTERBUILDER - CONSULTANT ACCESS TUNNEL
echo  ==========================================
echo.

REM Check backend is running
curl -s http://localhost:8000/api/health >nul 2>&1
if errorlevel 1 (
    echo  [!] Backend not running. Starting it now...
    start /B "" cmd /c "cd D:\INSTALLSURE\backend && D:\INSTALLSURE\backend\venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000"
    timeout /t 5 /nobreak >nul
    echo  [OK] Backend started on port 8000
)

echo  [OK] Backend is running on port 8000
echo.
echo  Starting secure tunnel via Cloudflare...
echo  (MasterBuilder will be accessible at a public HTTPS URL)
echo.
echo  ---------------------------------------------------
echo   SHARE THE URL BELOW WITH YOUR CONSULTANTS
echo   It will appear in a moment...
echo  ---------------------------------------------------
echo.

REM Start cloudflared tunnel to port 8000 (serves both API and frontend)
D:\AI\cloudflared.exe tunnel --url http://localhost:8000

echo.
echo  Tunnel closed. Consultants can no longer access the app.
pause
