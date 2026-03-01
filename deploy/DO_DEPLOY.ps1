$ErrorActionPreference = "Continue"
$DROPLET = "root@159.203.138.98"
$IP = "159.203.138.98"

Write-Host "=== INSTALLSURE DEPLOY ===" -ForegroundColor Cyan

# Step 1: Check files
Write-Host "[1] Checking local files..." -ForegroundColor Yellow
if (-not (Test-Path "D:\INSTALLSURE\backend\app\main.py")) { Write-Host "ERROR: No backend" -ForegroundColor Red; exit 1 }
if (-not (Test-Path "D:\INSTALLSURE\frontend\dist\index.html")) { Write-Host "ERROR: No frontend dist" -ForegroundColor Red; exit 1 }
Write-Host "  Files OK" -ForegroundColor Green

# Step 2: Prep dirs
Write-Host "[2] Preparing server dirs..." -ForegroundColor Yellow
ssh -o StrictHostKeyChecking=no $DROPLET "mkdir -p /app/backend/app /app/frontend/dist/assets /app/uploads && touch /app/backend/app/__init__.py"
Write-Host "  Dirs ready" -ForegroundColor Green

# Step 3: Upload backend files
Write-Host "[3] Uploading backend..." -ForegroundColor Yellow
$appFiles = Get-ChildItem "D:\INSTALLSURE\backend\app" -File
foreach ($f in $appFiles) {
    Write-Host "  -> $($f.Name)"
    scp -o StrictHostKeyChecking=no $f.FullName "${DROPLET}:/app/backend/app/$($f.Name)"
}
if (Test-Path "D:\INSTALLSURE\backend\requirements.txt") {
    scp -o StrictHostKeyChecking=no "D:\INSTALLSURE\backend\requirements.txt" "${DROPLET}:/app/backend/requirements.txt"
}
Write-Host "  Backend uploaded" -ForegroundColor Green

# Step 4: Upload frontend
Write-Host "[4] Uploading frontend..." -ForegroundColor Yellow
scp -o StrictHostKeyChecking=no "D:\INSTALLSURE\frontend\dist\index.html" "${DROPLET}:/app/frontend/dist/index.html"
if (Test-Path "D:\INSTALLSURE\frontend\dist\assets") {
    $assets = Get-ChildItem "D:\INSTALLSURE\frontend\dist\assets" -File
    foreach ($f in $assets) {
        Write-Host "  -> assets/$($f.Name)"
        scp -o StrictHostKeyChecking=no $f.FullName "${DROPLET}:/app/frontend/dist/assets/$($f.Name)"
    }
}
Write-Host "  Frontend uploaded" -ForegroundColor Green

# Step 5: Write .env and install packages
Write-Host "[5] Writing .env and installing packages..." -ForegroundColor Yellow
ssh -o StrictHostKeyChecking=no $DROPLET @"
cat > /app/backend/.env << 'ENVEOF'
ANTHROPIC_API_KEY=
DATABASE_URL=sqlite:////app/backend/data/masterbuilder.db
SECRET_KEY=installsure-prod-2024
UPLOAD_DIR=/app/uploads
FRONTEND_DIST=/app/frontend/dist
PORT=8000
ENVEOF
mkdir -p /app/backend/data
python3 -m venv /app/venv 2>/dev/null || true
/app/venv/bin/pip install --quiet --upgrade pip
/app/venv/bin/pip install --quiet fastapi==0.115.0 "uvicorn[standard]==0.30.6" sqlalchemy==2.0.36 python-dotenv==1.0.1 python-multipart==0.0.12 pydantic==2.9.2 anthropic==0.40.0 aiofiles==24.1.0 httpx==0.27.2
echo PACKAGES_OK
"@
Write-Host "  Packages installed" -ForegroundColor Green

# Step 6: Configure nginx
Write-Host "[6] Configuring nginx..." -ForegroundColor Yellow
ssh -o StrictHostKeyChecking=no $DROPLET @"
cat > /etc/nginx/sites-available/installsure << 'NGINXEOF'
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
    }
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 120s;
    }
    location / {
        root /app/frontend/dist;
        try_files $uri $uri/ /index.html;
        add_header Cache-Control "no-cache";
    }
}
NGINXEOF
ln -sf /etc/nginx/sites-available/installsure /etc/nginx/sites-enabled/installsure
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
echo NGINX_OK
"@
Write-Host "  Nginx OK" -ForegroundColor Green

# Step 7: Systemd service
Write-Host "[7] Starting service..." -ForegroundColor Yellow
ssh -o StrictHostKeyChecking=no $DROPLET @"
cat > /etc/systemd/system/installsure.service << 'SVCEOF'
[Unit]
Description=InstallSure FastAPI
After=network.target

[Service]
User=root
WorkingDirectory=/app/backend
Environment=PATH=/app/venv/bin
EnvironmentFile=/app/backend/.env
ExecStart=/app/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2
Restart=always
RestartSec=5
StandardOutput=append:/var/log/installsure.log
StandardError=append:/var/log/installsure.log

[Install]
WantedBy=multi-user.target
SVCEOF
systemctl daemon-reload
systemctl enable installsure
systemctl restart installsure
sleep 5
systemctl status installsure --no-pager
"@

# Health check
Write-Host "" 
Write-Host "Checking health..." -ForegroundColor Yellow
Start-Sleep 3
try {
    $r = Invoke-WebRequest -Uri "http://$IP/api/health" -TimeoutSec 15 -UseBasicParsing
    Write-Host ""
    Write-Host "============================================" -ForegroundColor Green
    Write-Host "  INSTALLSURE IS LIVE" -ForegroundColor Green
    Write-Host "  URL: http://$IP" -ForegroundColor Green
    Write-Host "  Share with your team: http://159.203.138.98" -ForegroundColor Green
    Write-Host "============================================" -ForegroundColor Green
} catch {
    Write-Host "Health check failed. Checking logs..." -ForegroundColor Red
    ssh -o StrictHostKeyChecking=no $DROPLET "tail -40 /var/log/installsure.log"
}
