# Deployment Guide - Vercel

## Quick Start

### Prerequisites
- ✅ GitHub repository with code pushed
- ✅ Vercel account (vercel.com)
- ✅ Turso database created (turso.tech)
- ✅ OpenRouter API key

### Environment Variables Setup

Before deploying, add these to Vercel:

**Settings → Environment Variables**

```
DATABASE_URL=libsql://your-database-name.turso.io
TURSO_AUTH_TOKEN=<your-turso-auth-token>
OPENROUTER_API_KEY=<your-openrouter-key>
NODE_ENV=production
```

### Deploy to Vercel

#### Option 1: Git Integration (Recommended)

1. **Connect GitHub**
   - Go to vercel.com/new
   - Select your GitHub repository
   - Vercel imports `vercel.json` settings automatically

2. **Configure Environment Variables**
   - Add the 4 variables above in project settings
   - Apply to Production environment

3. **Deploy**
   - Vercel auto-builds using `yarn build`
   - Deployer generates `.vercel/output/`
   - Functions deployed to serverless

#### Option 2: Vercel CLI

```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Deploy
vercel --prod

# Set environment variables
vercel env add DATABASE_URL
vercel env add TURSO_AUTH_TOKEN
vercel env add OPENROUTER_API_KEY
vercel env add NODE_ENV production
```

### Post-Deployment

1. **Check Deployment**
   - Visit your Vercel deployment URL
   - Frontend should load (dark theme dashboard)

2. **Test API Routes**
   ```bash
   # Health check
   curl https://your-app.vercel.app/api/health
   
   # List cached PRs
   curl https://your-app.vercel.app/api/list-prs
   
   # Analyze PRs (POST)
   curl -X POST https://your-app.vercel.app/api/analyze-prs \
     -H "Content-Type: application/json" \
     -d '{"limit": 5, "filter": "feat"}'
   ```

3. **Check Logs**
   - Vercel Dashboard → Deployments → Logs
   - Look for successful initialization messages

---

## Architecture

### Build Process

```
yarn build
  ↓
@mastra/deployer-vercel detects VercelDeployer config
  ↓
Generates .vercel/output/ (Vercel's build format)
  ├── config.json (routing rules)
  └── functions/index.func/ (serverless function)
      ├── API handlers
      ├── Static assets
      └── node_modules (dependencies)
```

### Deployment Format

- **Output Directory:** `.vercel/output/`
- **Entry Point:** `.vercel/output/functions/index.func/index.mjs`
- **Config:** `vercel.json` (references output directory)
- **Function Timeout:** 300 seconds (set in VercelDeployer)
- **Memory:** 1024 MB (set in VercelDeployer)
- **Regions:** sfo1, iad1

### Environment Variables at Runtime

```
DATABASE_URL → Turso cloud database
TURSO_AUTH_TOKEN → Turso authentication
OPENROUTER_API_KEY → LLM API for PR analysis
NODE_ENV → production
```

---

## Troubleshooting

### Build Fails

**Error:** `yarn build` fails

**Solution:**
1. Run locally: `yarn build`
2. Check output in terminal
3. Fix TypeScript errors: `yarn lint`
4. Check environment variables in Vercel dashboard

### Database Connection Failed

**Error:** `Failed to connect to database`

**Solution:**
1. Verify DATABASE_URL format: `libsql://your-db.turso.io`
2. Check TURSO_AUTH_TOKEN is set
3. Test locally with correct .env
4. Restart deployment after adding variables

### API Routes Return 404

**Error:** `/api/analyze-prs` returns 404

**Solution:**
1. Check deployment log for errors
2. Verify `.vercel/output/config.json` has correct routing
3. Check function was created: `.vercel/output/functions/index.func/`
4. Redeploy: `vercel --prod --force`

### Functions Timeout

**Error:** `504 Function execution timeout`

**Solution:**
- PR analysis with 10+ PRs may exceed 300s
- Reduce limit in frontend (default: 10 PRs)
- Or upgrade Vercel Pro for longer timeouts

---

## Monitoring

### Vercel Dashboard

- **Logs:** Real-time function execution logs
- **Deployments:** View each build status
- **Analytics:** Function duration, requests, errors
- **Environment Variables:** Verify they're set

### Application Logs

The app logs include prefix tags for debugging:

```
[GitHub Fetcher] - PR fetching operations
[API] - Request handling
[Workflow] - PR analysis workflow
[PR Analyzer] - OpenRouter LLM calls
```

---

## GitHub Actions Integration

### Update GitHub Actions to Call Vercel

**File:** `.github/workflows/analyze-prs.yml`

```yaml
name: Analyze Angular PRs

on:
  schedule:
    - cron: '0 9 * * 1,5'  # Monday & Friday 9 AM UTC
  workflow_dispatch:

jobs:
  analyze:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Trigger Vercel Analysis
        run: |
          curl -X POST https://${{ secrets.VERCEL_URL }}/api/analyze-prs \
            -H "Content-Type: application/json" \
            -d '{"limit": 10, "filter": "feat"}'
        env:
          VERCEL_URL: your-app.vercel.app
```

Add to GitHub Secrets:
- `VERCEL_URL`: Your Vercel deployment URL

---

## Performance Notes

- **First Deploy:** ~40 seconds build time
- **Subsequent Deploys:** ~30 seconds (faster with cached dependencies)
- **Cold Start:** ~1-2 seconds for API routes
- **PR Analysis (10 PRs):** ~20-40 seconds total
  - GitHub fetch: 2-5s
  - OpenRouter LLM: 15-30s
  - Database save: 1-2s

---

## Security Considerations

1. **Environment Variables:** All sensitive data in Vercel dashboard
   - Never commit `.env` files with actual values
   - Use `.env.example` for templates

2. **Database Access:** Turso handles auth token securely
   - Token stored in Vercel environment only
   - Connection via HTTPS

3. **API Calls:** OpenRouter API key is private
   - Calls made from Vercel serverless function
   - Keys not exposed to frontend

4. **CORS:** All requests from same origin
   - Frontend and API on same domain
   - No CORS issues

---

## Rollback & Revert

### Rollback to Previous Deploy

```bash
vercel rollback
```

### Manual Redeployment

```bash
git push origin main  # Triggers automatic deployment if configured
# OR
vercel --prod
```

---

## Next Steps

After deployment:

1. ✅ Test all API routes
2. ✅ Verify database connection
3. ✅ Update GitHub Actions to call Vercel endpoint
4. ✅ Monitor logs for errors
5. ✅ Share frontend URL with team

---

## Support

- **Vercel Docs:** vercel.com/docs
- **Mastra Docs:** mastra.ai/docs
- **Turso Docs:** turso.tech/docs
- **OpenRouter Docs:** openrouter.ai/docs
