@echo off
echo.
echo ================================================
echo  MasterBuilder - Consultant Access Tunnel
echo ================================================
echo  Starting cloudflared tunnel on port 8000...
echo  The URL below is shareable with consultants.
echo ================================================
echo.
D:\AI\cloudflared.exe tunnel --url http://localhost:8000
pause
