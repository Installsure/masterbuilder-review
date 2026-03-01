@echo off
:: ============================================================
:: MasterBuilder - Deploy to DigitalOcean
:: Edit SERVER_IP and DOMAIN before running
:: Requires: OpenSSH installed on Windows (built-in on Win10/11)
:: ============================================================

set SERVER_IP=YOUR_DROPLET_IP
set DOMAIN=YOUR_DOMAIN_HERE
set SSH=ssh root@%SERVER_IP%
set SCP=scp -r

echo.
echo ================================================
echo  MasterBuilder Deployment to DigitalOcean
echo ================================================
echo  Server: %SERVER_IP%
echo  Domain: %DOMAIN%
echo ================================================
echo.

:: Build production frontend first
echo [1/5] Building production frontend...
cd /d D:\INSTALLSURE\frontend
call npm run build
if errorlevel 1 ( echo BUILD FAILED & pause & exit /b 1 )
echo Frontend built OK.

:: Upload files to server
echo [2/5] Uploading backend...
%SCP% D:\INSTALLSURE\backend root@%SERVER_IP%:/app/

echo [3/5] Uploading frontend dist...
%SCP% D:\INSTALLSURE\frontend\dist root@%SERVER_IP%:/app/frontend/

echo [4/5] Uploading deploy configs...
%SCP% D:\INSTALLSURE\deploy\nginx.conf root@%SERVER_IP%:/tmp/nginx.conf
%SCP% D:\INSTALLSURE\deploy\masterbuilder.service root@%SERVER_IP%:/tmp/masterbuilder.service

:: Install deps and restart
echo [5/5] Installing dependencies and restarting app...
%SSH% "cd /app/backend && /app/venv/bin/pip install -r requirements.txt -q && systemctl restart masterbuilder && systemctl status masterbuilder --no-pager"

echo.
echo ================================================
echo  Deployment complete!
echo  Visit: https://%DOMAIN%
echo ================================================
pause
