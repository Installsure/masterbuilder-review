@echo off
:: ============================================================
:: MasterBuilder - STABLE CONSULTANT ACCESS
:: This script ensures a NAMED Cloudflare tunnel so the URL
:: doesn't change on restart. One-time setup required.
:: ============================================================

echo ============================================================
echo  MasterBuilder Consultant Access Manager
echo ============================================================
echo.

:: Check if cloudflared is already authenticated
if not exist "%USERPROFILE%\.cloudflared\cert.pem" (
    echo [FIRST TIME SETUP] You need to authenticate once:
    echo.
    echo 1. Go to: https://dash.cloudflare.com/ and create a FREE account
    echo 2. Run: D:\AI\cloudflared.exe tunnel login
    echo 3. This opens a browser - click your domain/authorize
    echo 4. Then run this script again
    echo.
    echo --- OR use Quick Tunnel (URL changes each restart) ---
    echo Current temporary URL is in D:\AI\tunnel_err.txt
    goto :quick_tunnel
)

:: Check if named tunnel exists
D:\AI\cloudflared.exe tunnel list 2>&1 | findstr "masterbuilder" >nul
if errorlevel 1 (
    echo Creating named tunnel "masterbuilder"...
    D:\AI\cloudflared.exe tunnel create masterbuilder
    echo.
    echo Now configure DNS - add CNAME record:
    echo   masterbuilder.yourdomain.com -> [tunnel-id].cfargotunnel.com
    echo.
)

echo Starting MasterBuilder tunnel...
D:\AI\cloudflared.exe tunnel --url http://localhost:5173 run masterbuilder
goto :end

:quick_tunnel
echo.
echo Starting quick tunnel (temporary URL)...
start /B D:\AI\cloudflared.exe tunnel --url http://localhost:5173 > D:\AI\tunnel_out.txt 2> D:\AI\tunnel_err.txt

echo Waiting for tunnel URL...
timeout /T 5 /NOBREAK >nul

:: Extract the tunnel URL
for /f "tokens=*" %%i in ('findstr "trycloudflare.com" D:\AI\tunnel_err.txt') do (
    echo %%i
)
echo.
echo Copy the https://xxxx.trycloudflare.com URL above and share with consultants.
echo NOTE: This URL changes every time you restart. For stable URL, set up Cloudflare account.

:end
pause
