#!/usr/bin/env pwsh
# MASTERBUILDER FULL DEPLOY — uploads ALL backend + frontend to droplet
# Run from Windows: powershell -ExecutionPolicy Bypass -File D:\INSTALLSURE\deploy\FULL_DEPLOY.ps1
# Requires: ssh/scp available (built into Windows 10/11)

$DROPLET_IP = "159.203.138.98"
$DROPLET_USER = "root"
$BACKEND_LOCAL = "D:\INSTALLSURE\backend"
$FRONTEND_LOCAL = "D:\INSTALLSURE\frontend\dist"
$SSH = "ssh -o StrictHostKeyChecking=no ${DROPLET_USER}@${DROPLET_IP}"

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  MASTERBUILDER FULL DEPLOY TO $DROPLET_IP" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# ── Step 1: Verify local files exist ─────────────────────────────────────────
Write-Host "[1/7] Verifying local files..." -ForegroundColor Yellow
if (-not (Test-Path "$BACKEND_LOCAL\app\main.py")) {
    Write-Host "ERROR: Backend not found at $BACKEND_LOCAL" -ForegroundColor Red; exit 1
}
if (-not (Test-Path "$FRONTEND_LOCAL\index.html")) {
    Write-Host "ERROR: Frontend dist not found. Run 'npm run build' in D:\INSTALLSURE\frontend first." -ForegroundColor Red
    Write-Host "Checking if dist exists at all..." -ForegroundColor Yellow
    Get-ChildItem "D:\INSTALLSURE\frontend\dist" -ErrorAction SilentlyContinue
    exit 1
}
Write-Host "  Backend: OK ($BACKEND_LOCAL)" -ForegroundColor Green
Write-Host "  Frontend dist: OK ($FRONTEND_LOCAL)" -ForegroundColor Green

# ── Step 2: Prepare server directories ───────────────────────────────────────
Write-Host ""
Write-Host "[2/7] Preparing server directories..." -ForegroundColor Yellow
Invoke-Expression "$SSH 'mkdir -p /app/backend/app /app/frontend/dist/assets /app/uploads /app/venv'"
Write-Host "  Directories ready" -ForegroundColor Green

# ── Step 3: Upload backend Python files ──────────────────────────────────────
Write-Host ""
Write-Host "[3/7] Uploading backend..." -ForegroundColor Yellow

# Upload app/ directory files individually (scp -r can fail on Windows for dirs)
$appFiles = Get-ChildItem "$BACKEND_LOCAL\app" -File | Where-Object { $_.Extension -in ".py" }
foreach ($f in $appFiles) {
    Write-Host "  -> app/$($f.Name)"
    & scp -o StrictHostKeyChecking=no "$($f.FullName)" "${DROPLET_USER}@${DROPLET_IP}:/app/backend/app/$($f.Name)"
}

# Upload root backend files
$rootFiles = @("requirements.txt", ".env")
foreach ($f in $rootFiles) {
    $path = "$BACKEND_LOCAL\$f"
    if (Test-Path $path) {
        Write-Host "  -> $f"
        & scp -o StrictHostKeyChecking=no "$path" "${DROPLET_USER}@${DROPLET_IP}:/app/backend/$f"
    }
}

# Create data directory and ensure __init__.py exists
Invoke-Expression "$SSH 'mkdir -p /app/backend/app/models /app/backend/app/routers /app/backend/data && touch /app/backend/app/__init__.py /app/backend/app/models/__init__.py /app/backend/app/routers/__init__.py'"
Write-Host "  Backend upload complete" -ForegroundColor Green

# ── Step 4: Upload frontend dist ─────────────────────────────────────────────
Write-Host ""
Write-Host "[4/7] Uploading frontend..." -ForegroundColor Yellow

# Upload index.html
& scp -o StrictHostKeyChecking=no "$FRONTEND_LOCAL\index.html" "${DROPLET_USER}@${DROPLET_IP}:/app/frontend/dist/index.html"

# Upload assets folder
$assets = Get-ChildItem "$FRONTEND_LOCAL\assets" -File
foreach ($f in $assets) {
    Write-Host "  -> assets/$($f.Name)"
    & scp -o StrictHostKeyChecking=no "$($f.FullName)" "${DROPLET_USER}@${DROPLET_IP}:/app/frontend/dist/assets/$($f.Name)"
}
Write-Host "  Frontend upload complete" -ForegroundColor Green

# ── Step 5: Install Python packages + write .env ─────────────────────────────
Write-Host ""
Write-Host "[5/7] Installing Python packages (this takes ~2 min)..." -ForegroundColor Yellow
Invoke-Expression "$SSH 'cd /app && python3 -m venv venv && /app/venv/bin/pip install --quiet --upgrade pip && /app/venv/bin/pip install --quiet fastapi==0.115.0 \"uvicorn[standard]==0.30.6\" sqlalchemy==2.0.36 psycopg2-binary==2.9.9 python-dotenv==1.0.1 python-multipart==0.0.12 pydantic==2.9.2 anthropic==0.40.0 aiofiles==24.1.0 httpx==0.27.2 alembic==1.13.3 faster-whisper==1.1.0 numpy sounddevice scipy && echo PACKAGES_OK'"
Write-Host "  Packages installed" -ForegroundColor Green

# Write production .env on server (overrides uploaded .env with production values)
Write-Host "  Writing production .env..."
$envContent = @"
ANTHROPIC_API_KEY=
DATABASE_URL=sqlite:////app/backend/data/masterbuilder.db
SECRET_KEY=masterbuilder-prod-$(Get-Random)-secret
UPLOAD_DIR=/app/uploads
FRONTEND_DIST=/app/frontend/dist
PORT=8000
"@
$envContent | & ssh -o StrictHostKeyChecking=no "${DROPLET_USER}@${DROPLET_IP}" "cat > /app/backend/.env"
Write-Host "  .env written" -ForegroundColor Green

# ── Step 6: Configure nginx ──────────────────────────────────────────────────
Write-Host ""
Write-Host "[6/7] Configuring nginx..." -ForegroundColor Yellow
$nginxConf = @"
server {
    listen 80;
    server_name _;
    client_max_body_size 100M;

    # Serve static frontend assets directly (fast, no proxy)
    location /assets/ {
        alias /app/frontend/dist/assets/;
        expires 1y;
        add_header Cache-Control "public, immutable";
        gzip_static on;
    }

    # Serve uploaded files (blueprints, photos)
    location /uploads/ {
        alias /app/uploads/;
        expires 7d;
    }

    # All API calls go to FastAPI backend
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 120s;
        proxy_connect_timeout 10s;
        proxy_send_timeout 120s;
    }

    # Everything else → serve index.html (React SPA routing)
    location / {
        root /app/frontend/dist;
        try_files \$uri \$uri/ /index.html;
        add_header Cache-Control "no-cache";
    }
}
"@
$nginxConf | & ssh -o StrictHostKeyChecking=no "${DROPLET_USER}@${DROPLET_IP}" "cat > /etc/nginx/sites-available/masterbuilder"
Invoke-Expression "$SSH 'ln -sf /etc/nginx/sites-available/masterbuilder /etc/nginx/sites-enabled/masterbuilder && rm -f /etc/nginx/sites-enabled/default && nginx -t && systemctl reload nginx && echo NGINX_OK'"
Write-Host "  Nginx configured and reloaded" -ForegroundColor Green

# ── Step 7: Install systemd service + start ───────────────────────────────────
Write-Host ""
Write-Host "[7/7] Installing systemd service and starting..." -ForegroundColor Yellow
$serviceConf = @"
[Unit]
Description=MasterBuilder FastAPI Application
After=network.target
StartLimitIntervalSec=60
StartLimitBurst=5

[Service]
Type=simple
User=root
WorkingDirectory=/app/backend
Environment=PATH=/app/venv/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin
EnvironmentFile=/app/backend/.env
ExecStart=/app/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2 --log-level info
Restart=always
RestartSec=5
StandardOutput=append:/var/log/masterbuilder.log
StandardError=append:/var/log/masterbuilder.log

[Install]
WantedBy=multi-user.target
"@
$serviceConf | & ssh -o StrictHostKeyChecking=no "${DROPLET_USER}@${DROPLET_IP}" "cat > /etc/systemd/system/masterbuilder.service"
Invoke-Expression "$SSH 'systemctl daemon-reload && systemctl enable masterbuilder && systemctl restart masterbuilder && sleep 4 && systemctl status masterbuilder --no-pager'"
Write-Host "  Service installed and started" -ForegroundColor Green

# ── Final health check ────────────────────────────────────────────────────────
Write-Host ""
Write-Host "Waiting 5 seconds for startup..." -ForegroundColor Yellow
Start-Sleep 5

Write-Host "Running health check..." -ForegroundColor Yellow
try {
    $resp = Invoke-WebRequest -Uri "http://$DROPLET_IP/api/health" -TimeoutSec 15 -UseBasicParsing
    $json = $resp.Content | ConvertFrom-Json
    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Green
    Write-Host "  DEPLOY SUCCESSFUL" -ForegroundColor Green
    Write-Host "  Health: $($resp.StatusCode) — $($json.status) v$($json.version)" -ForegroundColor Green
    Write-Host "  MasterBuilder live at: http://$DROPLET_IP/" -ForegroundColor Green
    Write-Host "  API at: http://$DROPLET_IP/api/" -ForegroundColor Green
    Write-Host "  Logs: ssh root@$DROPLET_IP 'tail -f /var/log/masterbuilder.log'" -ForegroundColor Green
    Write-Host "============================================================" -ForegroundColor Green
} catch {
    Write-Host ""
    Write-Host "Health check failed — checking logs..." -ForegroundColor Red
    & ssh -o StrictHostKeyChecking=no "root@159.203.138.98" "tail -30 /var/log/masterbuilder.log"
    Write-Host ""
    Write-Host "Manual check: ssh root@159.203.138.98 then: systemctl status masterbuilder" -ForegroundColor Yellow
}
