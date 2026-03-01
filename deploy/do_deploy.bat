@echo off
setlocal
set SERVER=root@159.203.138.98
set SSHPASS=

echo ========================================
echo  MasterBuilder - Full DO Deployment
echo ========================================

echo.
echo [1/6] Writing .env to server...
ssh %SERVER% "cat > /app/backend/.env << 'EOF'" < nul
ssh %SERVER% "printf 'ANTHROPIC_API_KEY=\nDATABASE_URL=postgresql://masterbuilder:MB_Pass_2024!@localhost:5432/masterbuilder\nSECRET_KEY=masterbuilder-prod-secret-2024\nUPLOAD_DIR=/app/uploads\nFRONTEND_DIST=/app/frontend/dist\nPORT=8000\n' > /app/backend/.env && echo ENV_OK"

echo.
echo [2/6] Uploading backend...
scp -r D:\INSTALLSURE\backend\app %SERVER%:/app/backend/
scp D:\INSTALLSURE\backend\requirements.txt %SERVER%:/app/backend/

echo.
echo [3/6] Uploading frontend dist...
scp -r D:\INSTALLSURE\frontend\dist\* %SERVER%:/app/frontend/dist/

echo.
echo [4/6] Installing Python dependencies...
ssh %SERVER% "/app/venv/bin/pip install -r /app/backend/requirements.txt --quiet && echo DEPS_OK"

echo.
echo [5/6] Configuring nginx and systemd...
scp D:\INSTALLSURE\deploy\nginx.conf %SERVER%:/etc/nginx/sites-available/masterbuilder
ssh %SERVER% "ln -sf /etc/nginx/sites-available/masterbuilder /etc/nginx/sites-enabled/masterbuilder && rm -f /etc/nginx/sites-enabled/default && nginx -t && systemctl reload nginx && echo NGINX_OK"

scp D:\INSTALLSURE\deploy\masterbuilder.service %SERVER%:/etc/systemd/system/masterbuilder.service
ssh %SERVER% "useradd -r -s /bin/false masterbuilder 2>/dev/null; chown -R masterbuilder:masterbuilder /app && systemctl daemon-reload && systemctl enable masterbuilder && systemctl restart masterbuilder && sleep 3 && systemctl status masterbuilder --no-pager && echo SERVICE_OK"

echo.
echo [6/6] Opening firewall...
ssh %SERVER% "ufw allow 22 && ufw allow 80 && ufw allow 443 && ufw --force enable && echo UFW_OK"

echo.
echo ========================================
echo  DEPLOYMENT COMPLETE
echo  Visit: http://159.203.138.98
echo ========================================
pause
