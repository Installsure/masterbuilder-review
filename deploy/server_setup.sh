# MasterBuilder Server Setup Script
# Run this in the DigitalOcean console

set -e

echo "=== [1/5] Writing .env ==="
cat > /app/backend/.env << 'ENVEOF'
ANTHROPIC_API_KEY=
DATABASE_URL=postgresql://masterbuilder:MB_Pass_2024!@localhost:5432/masterbuilder
SECRET_KEY=masterbuilder-prod-secret-2024
UPLOAD_DIR=/app/uploads
FRONTEND_DIST=/app/frontend/dist
PORT=8000
ENVEOF
echo "ENV OK"

echo "=== [2/5] Installing pip packages ==="
/app/venv/bin/pip install --quiet fastapi==0.115.0 "uvicorn[standard]==0.30.6" sqlalchemy==2.0.36 psycopg2-binary==2.9.9 python-dotenv==1.0.1 python-multipart==0.0.12 pydantic==2.9.2 anthropic==0.40.0 aiofiles==24.1.0 httpx==0.27.2 alembic==1.13.3
echo "DEPS OK"

echo "=== [3/5] Setting up nginx ==="
cat > /etc/nginx/sites-available/masterbuilder << 'NGINXEOF'
server {
    listen 80;
    server_name _;
    client_max_body_size 50M;
    location /assets/ {
        alias /app/frontend/dist/assets/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
        proxy_connect_timeout 10s;
    }
}
NGINXEOF
ln -sf /etc/nginx/sites-available/masterbuilder /etc/nginx/sites-enabled/masterbuilder
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
echo "NGINX OK"

echo "=== [4/5] Setting up systemd service ==="
cat > /etc/systemd/system/masterbuilder.service << 'SVCEOF'
[Unit]
Description=MasterBuilder FastAPI App
After=network.target postgresql.service

[Service]
User=root
WorkingDirectory=/app/backend
Environment="PATH=/app/venv/bin"
EnvironmentFile=/app/backend/.env
ExecStart=/app/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
SVCEOF
systemctl daemon-reload
systemctl enable masterbuilder
echo "SERVICE CONFIGURED OK"

echo "=== [5/5] Firewall ==="
ufw allow 22
ufw allow 80
ufw allow 443
ufw --force enable
echo "UFW OK"

echo ""
echo "========================================"
echo " SETUP COMPLETE - now upload app files"
echo "========================================"
