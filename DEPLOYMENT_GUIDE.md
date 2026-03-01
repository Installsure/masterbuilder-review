# MasterBuilder — Production Deployment Guide
## Recommendation: Railway.app (Backend) + Vercel (Frontend)

---

## TL;DR — Best Path for Your Situation

**For employee access (50–200 users, Indiana/Kentucky operations):**
- **Recommended: Railway.app** — ~$20–40/month, no DevOps required, deploy from GitHub in minutes
- **Fallback: AWS** — More powerful but complex; recommended only if you need 500+ users or HIPAA/ISO compliance

---

## OPTION 1 — Railway.app (RECOMMENDED)

### Why Railway Over AWS/Azure for This Stage
- **5-minute deploy** from GitHub vs 2–8 hours of AWS configuration
- **No DevOps knowledge needed** — it reads your Dockerfile and handles everything
- **~$25/month** for your workload vs ~$80–200/month for AWS equivalent
- **Automatic SSL, custom domains, scaling**
- **Your app is already Dockerized** — Railway will pick it up automatically

### Deploy Steps

#### Step 1: Push to GitHub
```bash
# Create GitHub repo if you haven't
# In D:\INSTALLSURE
git init
git add .
git commit -m "MasterBuilder v1.0 - production deploy"

# Create private repo at github.com then:
git remote add origin https://github.com/YOUR_USERNAME/masterbuilder.git
git push -u origin main
```

#### Step 2: Deploy Backend to Railway
1. Go to **railway.app** → New Project → Deploy from GitHub
2. Select your `masterbuilder` repo
3. Set root directory to `/backend`
4. Railway auto-detects your `Dockerfile`
5. Add environment variables:
   ```
   ANTHROPIC_API_KEY=sk-ant-...your key...
   DATABASE_URL=postgresql://...  (Railway provides this)
   UPLOAD_DIR=/app/uploads
   ```
6. Railway gives you: `https://masterbuilder-api.up.railway.app`

#### Step 3: Deploy Frontend to Vercel
1. Go to **vercel.com** → New Project → Import from GitHub
2. Select same repo, set root to `/frontend`
3. Set environment variable:
   ```
   VITE_API_URL=https://masterbuilder-api.up.railway.app
   ```
4. Update `vite.config.js` for production:
   ```js
   // vite.config.js — production build
   export default defineConfig({
     plugins: [react()],
     build: { outDir: 'dist' }
   })
   ```
5. Vercel gives you: `https://masterbuilder.vercel.app`
6. **Add custom domain**: `app.masterbuilder.com` → free SSL included

#### Step 4: Update Frontend API URL
Change one line in your App.jsx:
```js
// Before (dev)
const API = axios.create({ baseURL: '/api' })

// After (production — uses env var)
const API = axios.create({ 
  baseURL: import.meta.env.VITE_API_URL || '/api' 
})
```

#### Step 5: Employee Access
Share: `https://app.masterbuilder.com`  
Users log in, no install required, works on phone/tablet/desktop.

---

## OPTION 2 — Microsoft Azure (If You Want Microsoft Ecosystem)

### Best for: Office 365 integration, Active Directory SSO, enterprise compliance

**Azure App Service** (simplest Azure path):
```
Backend: Azure App Service B2 (~$55/month)
Frontend: Azure Static Web Apps (~$9/month)  
Database: Azure Database for PostgreSQL Flexible (~$25/month)
Total: ~$90/month
```

**Deploy steps:**
1. Install Azure CLI: `winget install Microsoft.AzureCLI`
2. `az login`
3. `az webapp up --name masterbuilder-api --resource-group masterbuilder-rg --runtime PYTHON:3.11`
4. For frontend: `az staticwebapp create`

**Azure advantages:** Active Directory integration (employees log in with company Microsoft accounts), compliance certifications, Indiana/Kentucky region data residency available.

---

## OPTION 3 — AWS (Most Powerful, Most Complex)

### Best for: 500+ users, full control, enterprise features

**Minimum AWS stack:**
```
EC2 t3.small:     ~$17/month (backend)
RDS PostgreSQL:   ~$25/month (database)
S3 + CloudFront:  ~$5/month  (frontend + file uploads)
Route 53:         ~$1/month  (DNS)
Total:            ~$48/month
```

**Deploy steps:**
```bash
# Package backend as Docker
cd D:\INSTALLSURE\backend
docker build -t masterbuilder-api .

# Push to AWS ECR
aws ecr create-repository --repository-name masterbuilder-api
docker tag masterbuilder-api:latest YOUR_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/masterbuilder-api:latest
docker push YOUR_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/masterbuilder-api:latest

# Deploy to ECS Fargate (no server management)
# OR deploy to EC2 directly
```

---

## DATABASE — Switch from SQLite to PostgreSQL

**Your app uses SQLite** (`installsure.db`). For production, you need PostgreSQL.

All three platforms above provide managed PostgreSQL. Migration is easy:

```bash
# Railway provides DATABASE_URL automatically
# Your app already uses SQLAlchemy — just change the URL:
DATABASE_URL=postgresql://user:password@host:5432/masterbuilder

# One-time migration (run once after deploy):
cd D:\INSTALLSURE\backend
python migrate_to_postgres.py
```

Create `migrate_to_postgres.py`:
```python
import sqlite3, psycopg2, os
# Reads from installsure.db, writes to PostgreSQL
# (full script available — ask Chamberlain)
```

---

## FILE UPLOADS (Whispering Pines PDFs, etc.)

Your uploaded PDFs/PNGs need to move from local disk to cloud storage:

**Railway:** Mount a persistent volume → files survive restarts  
**AWS:** Move uploads to S3 bucket (free tier: 5GB)  
**Azure:** Use Azure Blob Storage (~$0.02/GB)

Update your backend `.env`:
```
# For AWS S3
USE_S3=true
AWS_BUCKET=masterbuilder-uploads
AWS_REGION=us-east-1

# For Azure Blob
USE_AZURE_BLOB=true
AZURE_STORAGE_CONNECTION_STRING=...
```

---

## LOCAL LLM (Whisper + Ollama) — DOES NOT GO TO CLOUD

**Important:** Your Whisper voice server and Ollama (local LLM) stay on your office machine.  
They are **too large** for affordable cloud hosting.

Architecture after deploy:
```
Employee's phone/computer
        ↓
app.masterbuilder.com (Railway/Vercel)
        ↓
masterbuilder-api.railway.app (backend)
        ↓
Your Office PC [port 8766 Whisper + port 11434 Ollama]
  (for voice features, employees need to be on-site or VPN)
```

For remote voice access, add to your office router:
- Port forward 8766 → your PC
- Use ngrok or Cloudflare tunnel for voice endpoint

---

## RECOMMENDED TIMELINE

| Day | Task |
|-----|------|
| Today | Create GitHub repo, push code |
| Today | Deploy to Railway (backend) + Vercel (frontend) |
| Today | Share staging URL with consultants for testing |
| Week 2 | Set up custom domain (app.masterbuilder.com) |
| Week 3 | Switch to PostgreSQL, migrate data |
| Week 4 | Give employees access, onboard team |

---

## COST SUMMARY

| Option | Monthly Cost | Setup Time | Best For |
|--------|-------------|------------|---------|
| Railway + Vercel | ~$25/month | 2 hours | ✅ Recommended |
| Azure App Service | ~$90/month | 4 hours | Microsoft shop |
| AWS (EC2+RDS) | ~$50/month | 8 hours | Power users |
| AWS (ECS Fargate) | ~$80/month | 6 hours | Auto-scaling |

---

## CONSULTANT ACCESS — RIGHT NOW (Before Production Deploy)

The Cloudflare tunnel is already running:
```
https://centered-peninsula-cooper-mood.trycloudflare.com
```

Share this with consultants TODAY for testing. It's live right now.

**Note:** This URL changes when you restart your computer. For permanent access, use Railway.

---

*Generated by Chamberlain AI — MasterBuilder v1.0 | February 2026*
