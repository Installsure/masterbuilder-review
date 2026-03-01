#!/bin/bash
# ============================================================
# MasterBuilder - DigitalOcean Server Setup Script
# Run as root on a fresh Ubuntu 24.04 droplet
# Usage: bash setup_server.sh
# ============================================================
set -e

echo "================================================"
echo "  MasterBuilder Server Setup"
echo "================================================"

# --- 1. System update ---
echo "[1/10] Updating system..."
apt-get update -qq && apt-get upgrade -y -qq

# --- 2. Install packages ---
echo "[2/10] Installing packages..."
apt-get install -y -qq \
    python3.11 python3.11-venv python3-pip \
    postgresql postgresql-contrib \
    nginx certbot python3-certbot-nginx \
    git ffmpeg curl ufw

# --- 3. Create app user ---
echo "[3/10] Creating app user..."
id -u masterbuilder &>/dev/null || useradd -m -s /bin/bash masterbuilder

# --- 4. PostgreSQL setup ---
echo "[4/10] Setting up PostgreSQL..."
DB_PASS=$(openssl rand -base64 24 | tr -dc 'a-zA-Z0-9' | head -c 20)
sudo -u postgres psql -c "CREATE USER masterbuilder WITH PASSWORD '$DB_PASS';" 2>/dev/null || true
sudo -u postgres psql -c "CREATE DATABASE masterbuilder OWNER masterbuilder;" 2>/dev/null || true
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE masterbuilder TO masterbuilder;" 2>/dev/null || true

echo "DATABASE_URL=postgresql://masterbuilder:${DB_PASS}@localhost:5432/masterbuilder"
echo ">>> SAVE THE ABOVE DATABASE_URL — you'll need it in .env <<<"

# --- 5. App directory ---
echo "[5/10] Setting up app directory..."
mkdir -p /app/backend /app/frontend/dist /app/uploads
chown -R masterbuilder:masterbuilder /app

# --- 6. Python venv ---
echo "[6/10] Creating Python virtualenv..."
python3.11 -m venv /app/venv
chown -R masterbuilder:masterbuilder /app/venv

# --- 7. Nginx config ---
echo "[7/10] Configuring nginx..."
cp /tmp/nginx.conf /etc/nginx/sites-available/masterbuilder
ln -sf /etc/nginx/sites-available/masterbuilder /etc/nginx/sites-enabled/masterbuilder
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

# --- 8. Systemd service ---
echo "[8/10] Installing systemd service..."
cp /tmp/masterbuilder.service /etc/systemd/system/masterbuilder.service
systemctl daemon-reload
systemctl enable masterbuilder

# --- 9. Firewall ---
echo "[9/10] Configuring firewall..."
ufw --force enable
ufw allow ssh
ufw allow 'Nginx Full'

# --- 10. Done ---
echo ""
echo "================================================"
echo "  Setup complete!"
echo "================================================"
echo ""
echo "NEXT STEPS:"
echo "  1. Upload your app: scp -r D:\INSTALLSURE root@YOUR_IP:/app"
echo "  2. Create /app/backend/.env with your settings"
echo "  3. Run: cd /app/backend && /app/venv/bin/pip install -r requirements.txt"
echo "  4. Run: POSTGRES_URL=<url> python migrate_to_postgres.py"
echo "  5. Run: systemctl start masterbuilder"
echo "  6. SSL: certbot --nginx -d yourdomain.com"
echo ""
echo "Database password: $DB_PASS"
echo "Save it now — it won't be shown again."
