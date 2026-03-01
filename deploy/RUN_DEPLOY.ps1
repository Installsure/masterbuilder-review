$ErrorActionPreference = "Stop"
$DROP = "root@159.203.138.98"
$SSH_OPTS = "-o StrictHostKeyChecking=no"
$BACK = "D:\INSTALLSURE\backend"
$FRONT = "D:\INSTALLSURE\frontend\dist"

Write-Host "=== InstallSure Deploy to $DROP ===" -ForegroundColor Cyan

# 1 - Verify local files
Write-Host "[1/7] Checking local files..." -ForegroundColor Yellow
if (-not (Test-Path "$BACK\app\main.py")) { Write-Host "ERROR: $BACK\app\main.py not found" -ForegroundColor Red; exit 1 }
if (-not (Test-Path "$FRONT\index.html")) { Write-Host "ERROR: $FRONT\index.html not found" -ForegroundColor Red; exit 1 }
Write-Host "  Local files OK" -ForegroundColor Green

# 2 - Prepare dirs on server
Write-Host "[2/7] Creating server directories..." -ForegroundColor Yellow
ssh $SSH_OPTS $DROP "mkdir -p /app/backend/app /app/frontend/dist/assets /app/uploads"
Write-Host "  Dirs OK" -ForegroundColor Green

# 3 - Upload backend Python files
Write-Host "[3/7] Uploading backend..." -ForegroundColor Yellow
$pyFiles = Get-ChildItem "$BACK\app" -Filter "*.py" -File
foreach ($f in $pyFiles) {
    Write-Host "  -> app/$($f.Name)"
    scp $SSH_OPTS "$($f.FullName)" "${DROP}:/app/backend/app/$($f.Name)"
}
if (Test-Path "$BACK\requirements.txt") {
    scp $SSH_OPTS "$BACK\requirements.txt" "${DROP}:/app/backend/requirements.txt"
}
Write-Host "  Backend upload OK" -ForegroundColor Green

# 4 - Upload frontend
Write-Host "[4/7] Uploading frontend..." -ForegroundColor Yellow
scp $SSH_OPTS "$FRONT\index.html" "${DROP}:/app/frontend/dist/index.html"
if (Test-Path "$FRONT\vite.svg") { scp $SSH_OPTS "$FRONT\vite.svg" "${DROP}:/app/frontend/dist/vite.svg" }
$assets = Get-ChildItem "$FRONT\assets" -File
foreach ($f in $assets) {
    Write-Host "  -> assets/$($f.Name)"
    scp $SSH_OPTS "$($f.FullName)" "${DROP}:/app/frontend/dist/assets/$($f.Name)"
}
Write-Host "  Frontend upload OK" -ForegroundColor Green

# 5 - Install packages + write .env
Write-Host "[5/7] Setting up Python venv and packages..." -ForegroundColor Yellow
ssh $SSH_OPTS $DROP "cd /app && python3 -m venv venv 2>/dev/null || true && /app/venv/bin/pip install --quiet --upgrade pip && /app/venv/bin/pip install --quiet fastapi==0.115.0 'uvicorn[standard]==0.30.6' sqlalchemy==2.0.36 psycopg2-binary==2.9.9 python-dotenv==1.0.1 python-multipart==0.0.12 pydantic==2.9.2 anthropic==0.40.0 aiofiles==24.1.0 httpx==0.27.2 alembic==1.13.3 && echo PACKAGES_OK"
ssh $SSH_OPTS $DROP @"
cat > /app/backend/.env << 'EOF'
ANTHROPIC_API_KEY=
DATABASE_URL=sqlite:////app/backend/data/masterbuilder.db
SECRET_KEY=installsure-prod-secret-2025
UPLOAD_DIR=/app/uploads
FRONTEND_DIST=/app/frontend/dist
PORT=8000
EOF
mkdir -p /app/backend/data
echo ENV_OK
"@
Write-Host "  Packages and .env OK" -ForegroundColor Green

# 6 - Configure nginx
Write-Host "[6/7] Configuring nginx..." -ForegroundColor Yellow
ssh $SSH_OPTS $DROP @"
cat > /etc/nginx/sites-available/installsure << 'EOF'
server {
    listen 80;
    server_name _;
    client_max_body_size 100M;
    location /assets/ {
        alias /app/frontend/dist/assets/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    location /uploads/ {
        alias /app/uploads/;
        expires 7d;
    }
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 120s;
        proxy_connect_timeout 10s;
    }
    location / {
        root /app/frontend/dist;
        try_files \$uri \$uri/ /index.html;
        add_header Cache-Control "no-cache";
    }
}
EOF
ln -sf /etc/nginx/sites-available/installsure /etc/nginx/sites-enabled/installsure
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx && echo NGINX_OK
"@
Write-Host "  Nginx OK" -ForegroundColor Green

# 7 - Systemd service
Write-Host "[7/7] Installing systemd service..." -ForegroundColor Yellow
ssh $SSH_OPTS $DROP @"
cat > /etc/systemd/system/installsure.service << 'EOF'
[Unit]
Description=InstallSure FastAPI Application
After=network.target
[Service]
Type=simple
User=root
WorkingDirectory=/app/backend
Environment=PATH=/app/venv/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin
EnvironmentFile=/app/backend/.env
ExecStart=/app/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2 --log-level info
Restart=always
RestartSec=5
StandardOutput=append:/var/log/installsure.log
StandardError=append:/var/log/installsure.log
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable installsure
systemctl restart installsure
sleep 5
systemctl status installsure --no-pager | head -20
"@
Write-Host "  Service installed and started" -ForegroundColor Green

# Health check
Write-Host "" 
Write-Host "Waiting 5 seconds..." -ForegroundColor Yellow
Start-Sleep 5
Write-Host "Running health check..." -ForegroundColor Yellow

$resp = Invoke-WebRequest -Uri "http://159.203.138.98/api/health" -TimeoutSec 15 -UseBasicParsing -ErrorAction SilentlyContinue
if ($resp -and $resp.StatusCode -eq 200) {
    Write-Host "" 
    Write-Host "============================================================" -ForegroundColor Green
    Write-Host "  DEPLOY SUCCESSFUL" -ForegroundColor Green
    Write-Host "  InstallSure live at: http://159.203.138.98" -ForegroundColor Green
    Write-Host "  API: http://159.203.138.98/api/" -ForegroundColor Green
    Write-Host "  Logs: ssh root@159.203.138.98 tail -f /var/log/installsure.log" -ForegroundColor Green
    Write-Host "============================================================" -ForegroundColor Green
} else {
    Write-Host "Health check failed - pulling logs..." -ForegroundColor Red
    ssh $SSH_OPTS $DROP "tail -40 /var/log/installsure.log 2>/dev/null || journalctl -u installsure -n 40 --no-pager"
}
