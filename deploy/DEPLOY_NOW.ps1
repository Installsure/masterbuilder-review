$IP = "159.203.138.98"
$USER = "root"
$SSH_CMD = "ssh -o StrictHostKeyChecking=no -o BatchMode=yes ${USER}@${IP}"

Write-Host "=== MASTERBUILDER DEPLOY TO $IP ===" -ForegroundColor Cyan

# Step 1: Build frontend
Write-Host "[1] Building frontend..." -ForegroundColor Yellow
Set-Location D:\INSTALLSURE\frontend
npm run build 2>&1 | Out-Null
if (-not (Test-Path "D:\INSTALLSURE\frontend\dist\index.html")) {
    Write-Host "FAILED: Frontend build failed" -ForegroundColor Red
    exit 1
}
Write-Host "    Frontend built OK" -ForegroundColor Green

# Step 2: Prep server dirs
Write-Host "[2] Prepping server..." -ForegroundColor Yellow
& ssh -o StrictHostKeyChecking=no -o BatchMode=yes "${USER}@${IP}" "mkdir -p /app/backend/app /app/frontend/dist/assets /app/uploads /app/data && touch /app/backend/app/__init__.py"
Write-Host "    Dirs ready" -ForegroundColor Green

# Step 3: Upload backend
Write-Host "[3] Uploading backend app files..." -ForegroundColor Yellow
$pyFiles = Get-ChildItem "D:\INSTALLSURE\backend\app" -Filter "*.py"
foreach ($f in $pyFiles) {
    & scp -o StrictHostKeyChecking=no -o BatchMode=yes $f.FullName "${USER}@${IP}:/app/backend/app/$($f.Name)"
    Write-Host "    -> $($f.Name)" -ForegroundColor Gray
}

# Upload requirements
if (Test-Path "D:\INSTALLSURE\backend\requirements.txt") {
    & scp -o StrictHostKeyChecking=no -o BatchMode=yes "D:\INSTALLSURE\backend\requirements.txt" "${USER}@${IP}:/app/backend/requirements.txt"
}
Write-Host "    Backend uploaded" -ForegroundColor Green

# Step 4: Upload frontend
Write-Host "[4] Uploading frontend dist..." -ForegroundColor Yellow
& scp -o StrictHostKeyChecking=no -o BatchMode=yes "D:\INSTALLSURE\frontend\dist\index.html" "${USER}@${IP}:/app/frontend/dist/index.html"
$assets = Get-ChildItem "D:\INSTALLSURE\frontend\dist\assets"
foreach ($f in $assets) {
    & scp -o StrictHostKeyChecking=no -o BatchMode=yes $f.FullName "${USER}@${IP}:/app/frontend/dist/assets/$($f.Name)"
}
Write-Host "    Frontend uploaded" -ForegroundColor Green

# Step 5: Write .env on server
Write-Host "[5] Writing production .env..." -ForegroundColor Yellow
$env_content = "ANTHROPIC_API_KEY=`nDATABASE_URL=sqlite:////app/backend/data/masterbuilder.db`nSECRET_KEY=masterbuilder-prod-secret-2024`nUPLOAD_DIR=/app/uploads`nFRONTEND_DIST=/app/frontend/dist`nPORT=8000`nOLLAMA_MODEL=llama3.2:latest"
$env_content | & ssh -o StrictHostKeyChecking=no -o BatchMode=yes "${USER}@${IP}" "cat > /app/backend/.env"
Write-Host "    .env written" -ForegroundColor Green

# Step 6: Install Python deps
Write-Host "[6] Installing Python packages (may take 2 min)..." -ForegroundColor Yellow
& ssh -o StrictHostKeyChecking=no -o BatchMode=yes "${USER}@${IP}" "cd /app && python3 -m venv venv 2>/dev/null; /app/venv/bin/pip install -q --upgrade pip && /app/venv/bin/pip install -q fastapi 'uvicorn[standard]' sqlalchemy python-dotenv python-multipart pydantic anthropic httpx aiofiles faster-whisper chromadb sentence-transformers && echo PACKAGES_OK"
Write-Host "    Packages installed" -ForegroundColor Green

# Step 7: Fix nginx
Write-Host "[7] Configuring nginx..." -ForegroundColor Yellow
$nginx = @'
server {
    listen 80;
    server_name _;
    client_max_body_size 100M;
    location /assets/ {
        alias /app/frontend/dist/assets/;
        expires 1y;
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
    }
}
'@
$nginx | & ssh -o StrictHostKeyChecking=no -o BatchMode=yes "${USER}@${IP}" "cat > /etc/nginx/sites-available/masterbuilder && ln -sf /etc/nginx/sites-available/masterbuilder /etc/nginx/sites-enabled/masterbuilder && rm -f /etc/nginx/sites-enabled/default && nginx -t && systemctl reload nginx && echo NGINX_OK"
Write-Host "    Nginx configured" -ForegroundColor Green

# Step 8: systemd service
Write-Host "[8] Installing systemd service..." -ForegroundColor Yellow
$svc = @'
[Unit]
Description=MasterBuilder
After=network.target

[Service]
User=root
WorkingDirectory=/app/backend
Environment=PATH=/app/venv/bin
EnvironmentFile=/app/backend/.env
ExecStart=/app/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2
Restart=always
RestartSec=5
StandardOutput=append:/var/log/masterbuilder.log
StandardError=append:/var/log/masterbuilder.log

[Install]
WantedBy=multi-user.target
'@
$svc | & ssh -o StrictHostKeyChecking=no -o BatchMode=yes "${USER}@${IP}" "cat > /etc/systemd/system/masterbuilder.service && systemctl daemon-reload && systemctl enable masterbuilder && systemctl restart masterbuilder && echo SERVICE_OK"
Write-Host "    Service started" -ForegroundColor Green

# Wait and health check
Write-Host ""
Write-Host "Waiting 6s for startup..." -ForegroundColor Yellow
Start-Sleep 6

$result = & curl.exe -s --max-time 10 "http://${IP}/api/health"
Write-Host ""
if ($result -match "ok") {
    Write-Host "============================================" -ForegroundColor Green
    Write-Host " DEPLOY COMPLETE - MasterBuilder is LIVE" -ForegroundColor Green
    Write-Host " URL: http://$IP" -ForegroundColor Green
    Write-Host " Health: $result" -ForegroundColor Green
    Write-Host "============================================" -ForegroundColor Green
} else {
    Write-Host "Health check response: $result" -ForegroundColor Yellow
    $logs = & ssh -o StrictHostKeyChecking=no -o BatchMode=yes "${USER}@${IP}" "tail -20 /var/log/masterbuilder.log 2>/dev/null"
    Write-Host "Server logs:" -ForegroundColor Red
    Write-Host $logs
}
