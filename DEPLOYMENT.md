# MasterBuilder - AWS Deployment Guide
# Recommended: AWS Elastic Beanstalk + EFS for persistent storage

## RECOMMENDATION: AWS over Azure/Microsoft

WHY AWS FOR MASTERBUILDER:
- Elastic Beanstalk = easiest Docker deployment, no Kubernetes knowledge needed
- EFS (Elastic File System) = persistent storage for SQLite DB and uploads
- Cost: ~$50-80/month for 1-50 users (t3.small instance)
- Free SSL via ACM (Amazon Certificate Manager)
- Route53 = easy custom domain (masterbuilder.lessocontracting.com)
- Better support for Python FastAPI than Azure App Service

---

## STEP 1: Prerequisites (one-time setup)

1. Create AWS account at aws.amazon.com
2. Install AWS CLI: https://aws.amazon.com/cli/
3. Install EB CLI: pip install awsebcli
4. Configure credentials: aws configure
   - Get keys from AWS Console > IAM > Users > Create User > Access Keys

---

## STEP 2: Set up the app for production

Create a .env.production file in D:\INSTALLSURE\backend:
```
ANTHROPIC_API_KEY=your-key-here
DATABASE_URL=sqlite:///./data/masterbuilder.db
SECRET_KEY=generate-a-random-64-char-string-here
UPLOAD_DIR=/app/uploads
PORT=8000
```

Update frontend to point at production backend:
In D:\INSTALLSURE\frontend\src\App.jsx, the API is already set to /api
which works through nginx proxy - no changes needed.

---

## STEP 3: Build and push with Elastic Beanstalk

From D:\INSTALLSURE, run these commands:

```bash
# Initialize EB project (first time only)
eb init masterbuilder --platform docker --region us-east-1

# Create the environment
eb create masterbuilder-prod --instance-type t3.small --single

# Deploy updates
eb deploy

# Open the app
eb open
```

EB will automatically:
- Build your Docker containers
- Assign a load balancer
- Give you a URL like: masterbuilder-prod.us-east-1.elasticbeanstalk.com

---

## STEP 4: Custom domain

1. Go to Route53 > Hosted Zones > Create Hosted Zone
2. Domain: lessocontracting.com (or whatever you own)
3. Add CNAME record pointing to your EB URL
4. Go to ACM (Certificate Manager) and request free SSL for the domain
5. Attach SSL cert to your EB load balancer

Result: https://masterbuilder.lessocontracting.com

---

## STEP 5: Persistent storage (IMPORTANT)

SQLite on EBS will be wiped on redeployment. For production:

Option A (simplest - good for < 20 users):
- Mount EFS to /app/data in your Dockerfile
- This persists the SQLite DB across deployments

Option B (proper production - 20+ users):
- Migrate to PostgreSQL on RDS
- Change DATABASE_URL to postgres://...
- Cost: ~$25/month for db.t3.micro

---

## STEP 6: For employees to access

Once deployed, share: https://masterbuilder.lessocontracting.com
- Works on any device, any browser
- No install required
- SSL encrypted

For extra security, add basic auth in nginx.conf or use AWS Cognito
(the actual AWS Cognito, not the memory module) for login.

---

## MONTHLY COST ESTIMATE (AWS)

- EC2 t3.small: $17/month
- EFS storage: $0.30/GB/month (maybe $5/month for your data)
- Route53 + ACM: $0.50/month
- Data transfer: ~$5/month
TOTAL: ~$28-35/month for 1-100 users

---

## IMMEDIATE OPTION: ngrok (Free, Right Now)

Before you deploy to AWS, use CONSULTANT_ACCESS.ps1 to share the app
instantly with consultants. Zero cost, zero setup. Just:
1. Install ngrok: winget install ngrok
2. Get free account at ngrok.com
3. Run: ngrok config add-authtoken <token>
4. Double-click CONSULTANT_ACCESS.ps1
