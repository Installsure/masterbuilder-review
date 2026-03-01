@echo off
setlocal
set SERVER=root@159.203.138.98
set DROPLET=159.203.138.98

echo.
echo ============================================================
echo   MASTERBUILDER + CHAMBERLAIN FULL DEPLOYMENT
echo   Target: %DROPLET%
echo   This script sets up everything from scratch.
echo ============================================================
echo.

echo [1/8] Testing SSH connection...
ssh -o ConnectTimeout=10 -o BatchMode=yes %SERVER% "echo SSH_OK" 2>&1
if errorlevel 1 (
    echo.
    echo ERROR: Cannot connect via SSH.
    echo Make sure your SSH key is set up for root@%DROPLET%
    echo If not, run: ssh-copy-id root@%DROPLET%
    pause
    exit /b 1
)
echo SSH connection OK.

echo.
echo [2/8] Setting up server base (nginx, postgres, python, dirs)...
ssh %SERVER% "apt-get update -qq && apt-get install -y -qq nginx postgresql python3-venv python3-pip 2>&1 | tail -5"
ssh %SERVER% "mkdir -p /app/backend /app/frontend/dist /app/uploads/vault /app/venv && python3 -m venv /app/venv && echo VENV_OK"

echo.
echo [3/8] Setting up PostgreSQL...
ssh %SERVER% "sudo -u postgres psql -tc \"SELECT 1 FROM pg_roles WHERE rolname='masterbuilder'\" | grep -q 1 || sudo -u postgres psql -c \"CREATE USER masterbuilder WITH PASSWORD 'MB_Pass_2024!'\" && sudo -u postgres psql -tc \"SELECT 1 FROM pg_database WHERE datname='masterbuilder'\" | grep -q 1 || sudo -u postgres createdb -O masterbuilder masterbuilder && echo POSTGRES_OK"

echo.
echo [4/8] Writing production .env...
ssh %SERVER% "cat > /app/backend/.env << 'ENVEOF'" < nul
ssh %SERVER% "printf 'ANTHROPIC_API_KEY=\nDATABASE_URL=postgresql://masterbuilder:MB_Pass_2024!@localhost:5432/masterbuilder\nSECRET_KEY=mb-prod-secret-tlc-2026\nUPLOAD_DIR=/app/uploads\nFRONTEND_DIST=/app/frontend/dist\nPORT=8000\n' > /app/backend/.env && echo ENV_OK"

echo.
echo [5/8] Uploading backend (FastAPI app)...
scp -r D:\INSTALLSURE\backend\app %SERVER%:/app/backend/
scp D:\INSTALLSURE\backend\requirements.txt %SERVER%:/app/backend/
echo Backend files uploaded.

echo.
echo [6/8] Installing Python dependencies (this takes ~2 minutes)...
ssh %SERVER% "/app/venv/bin/pip install --quiet --no-cache-dir -r /app/backend/requirements.txt && echo DEPS_OK"

echo.
echo [7/8] Uploading frontend dist (fresh full build)...
scp -r D:\INSTALLSURE\frontend\dist\. %SERVER%:/app/frontend/dist/
echo Frontend uploaded.

echo.
echo [8/8] Configuring nginx, systemd service, firewall, starting app...

REM Write nginx config
ssh %SERVER% "cat > /etc/nginx/sites-available/masterbuilder << 'NGINXEOF'" < nul
ssh %SERVER% "printf 'server {\n    listen 80;\n    server_name _;\n    client_max_body_size 50M;\n    location /assets/ {\n        alias /app/frontend/dist/assets/;\n        expires 1y;\n        add_header Cache-Control \"public, immutable\";\n    }\n    location / {\n        proxy_pass http://127.0.0.1:8000;\n        proxy_set_header Host $host;\n        proxy_set_header X-Real-IP $remote_addr;\n        proxy_read_timeout 120s;\n    }\n}\n' > /etc/nginx/sites-available/masterbuilder"

REM Write systemd service
ssh %SERVER% "cat > /etc/systemd/system/masterbuilder.service << 'SVCEOF'" < nul
ssh %SERVER% "printf '[Unit]\nDescription=MasterBuilder FastAPI\nAfter=network.target postgresql.service\n\n[Service]\nUser=root\nWorkingDirectory=/app/backend\nEnvironment=PATH=/app/venv/bin\nEnvironmentFile=/app/backend/.env\nExecStart=/app/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2\nRestart=always\nRestartSec=5\nStandardOutput=journal\nStandardError=journal\n\n[Install]\nWantedBy=multi-user.target\n' > /etc/systemd/system/masterbuilder.service"

REM Enable nginx site, start service, open firewall
ssh %SERVER% "ln -sf /etc/nginx/sites-available/masterbuilder /etc/nginx/sites-enabled/masterbuilder && rm -f /etc/nginx/sites-enabled/default && nginx -t && systemctl reload nginx && echo NGINX_OK"
ssh %SERVER% "systemctl daemon-reload && systemctl enable masterbuilder && systemctl restart masterbuilder && echo SERVICE_STARTED"
ssh %SERVER% "sleep 4 && systemctl is-active masterbuilder && echo SERVICE_ACTIVE"
ssh %SERVER% "ufw allow 22 && ufw allow 80 && ufw --force enable && echo UFW_OK"

echo.
echo [VERIFY] Checking health endpoint...
ssh %SERVER% "curl -s http://127.0.0.1:8000/api/health"

echo.
echo ============================================================
echo   DEPLOYMENT COMPLETE
echo   MasterBuilder: http://%DROPLET%
echo   API health:    http://%DROPLET%/api/health
echo ============================================================
echo.
echo If the site is not yet up, check logs with:
echo   ssh root@%DROPLET% journalctl -u masterbuilder -n 50
echo.
pause
