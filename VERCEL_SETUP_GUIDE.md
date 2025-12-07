# Vercel Setup & Configuration Guide

## Phase 3: Final Deployment Steps

### Step 1: Add Environment Variables to Vercel

#### Option A: Using Shell Script (Recommended)

```bash
# Make sure you're logged in to Vercel
vercel login

# Run the setup script from project root
./scripts/setup-vercel-env.sh
```

The script will:
- ✅ Read variables from `.env` file
- ✅ Validate all required vars exist
- ✅ Add to Vercel production environment via CLI
- ✅ Display confirmation

#### Option B: Manual Vercel Dashboard

1. Go to [vercel.com/dashboard](https://vercel.com/dashboard)
2. Select your project: `angular-pr-explainer`
3. Navigate to **Settings → Environment Variables**
4. Add these 4 variables for **Production** environment:

| Variable | Value | Example |
|----------|-------|---------|
| `DATABASE_URL` | Your Turso connection string | `libsql://my-db-abc123.turso.io` |
| `TURSO_AUTH_TOKEN` | Your Turso auth token | `eyJhbGc...` |
| `OPENROUTER_API_KEY` | Your OpenRouter API key | `sk-or-v1-...` |
| `NODE_ENV` | `production` | `production` |

5. Click **Save**

---

### Step 2: Verify Deployment

Check Vercel Deployments:

```bash
# View deployment status (requires Vercel CLI)
vercel deployments

# Or visit dashboard: https://vercel.com/dashboard/angular-pr-explainer/deployments
```

Expected output:
- Build: ✅ Success
- Status: Ready
- URL: `https://your-app.vercel.app`

---

### Step 3: Test API Routes

Once deployed, test endpoints:

```bash
# Health check
curl https://your-app.vercel.app/api/health

# List cached PRs
curl https://your-app.vercel.app/api/list-prs

# Analyze PRs (POST request)
curl -X POST https://your-app.vercel.app/api/analyze-prs \
  -H "Content-Type: application/json" \
  -d '{"limit": 5, "filter": "feat"}'
```

---

### Step 4: Update GitHub Actions Workflow

Update `.github/workflows/analyze-prs.yml` to call the Vercel endpoint:

**File:** `.github/workflows/analyze-prs.yml`

```yaml
name: Analyze Angular PRs

on:
  schedule:
    # Every Monday at 9 AM UTC
    - cron: '0 9 * * 1'
    # Every Friday at 9 AM UTC
    - cron: '0 9 * * 5'
  # Manual trigger
  workflow_dispatch:

jobs:
  analyze:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v4
      
      - name: Trigger PR Analysis on Vercel
        env:
          VERCEL_URL: ${{ secrets.VERCEL_DEPLOYMENT_URL }}
        run: |
          curl -X POST https://$VERCEL_URL/api/analyze-prs \
            -H "Content-Type: application/json" \
            -d '{"limit": 10, "filter": "feat"}'
      
      - name: Pull Latest Reports
        run: |
          git pull origin main --no-edit
          git add pr-reports/
          git diff-index --quiet HEAD || git commit -m "chore: update PR analysis - $(date +%Y-%m-%d)"
          git push origin main
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

#### Add GitHub Secret

1. Go to GitHub Repo → **Settings → Secrets and variables → Actions**
2. Click **New repository secret**
3. Add:
   - **Name:** `VERCEL_DEPLOYMENT_URL`
   - **Value:** Your Vercel deployment URL (e.g., `angular-pr-explainer.vercel.app`)

---

### Step 5: Verify GitHub Actions Integration

1. Go to GitHub Repo → **Actions**
2. Select **Analyze Angular PRs** workflow
3. Click **Run workflow → Run workflow** to test manually

Expected:
- ✅ Workflow triggers
- ✅ Calls Vercel `/api/analyze-prs` endpoint
- ✅ PR reports generated and committed

---

## Architecture Overview

```
GitHub Push
    ↓
Vercel Auto-Deploy (via Git Integration)
    ↓
Build: yarn build → .vercel/output/
    ↓
Deploy Serverless Functions
    ├── /api/analyze-prs (POST)
    ├── /api/list-prs (GET)
    └── /api/health (GET)
    ↓
GitHub Actions (Cron Schedule)
    ↓
POST to Vercel /api/analyze-prs
    ↓
PR Analysis + Database Cache
    ↓
Results Committed to GitHub
```

---

## Environment Variables Reference

### Required for Vercel Production

| Variable | Source | Example |
|----------|--------|---------|
| `DATABASE_URL` | Turso dashboard | `libsql://db-name.turso.io` |
| `TURSO_AUTH_TOKEN` | Turso dashboard | `eyJhbGc...` |
| `OPENROUTER_API_KEY` | OpenRouter settings | `sk-or-v1-...` |
| `NODE_ENV` | Set to `production` | `production` |

### Vercel Configuration

| Setting | Value |
|---------|-------|
| **Build Command** | `yarn build` |
| **Output Directory** | `.vercel/output` |
| **Node Version** | 22.x or higher |
| **Function Timeout** | 300 seconds |
| **Memory** | 1024 MB |

---

## Troubleshooting

### Build Fails on Vercel

**Problem:** `yarn build` fails during Vercel deployment

**Solution:**
1. Check build logs: Vercel Dashboard → Deployments → Logs
2. Run locally: `yarn build`
3. Fix TypeScript errors: `yarn lint`
4. Commit and push again

### API Routes Return 404

**Problem:** `/api/analyze-prs` returns 404 after deployment

**Solution:**
1. Verify `.vercel/output/functions/` exists after build
2. Check `vercel.json` has correct `outputDirectory: ".vercel/output"`
3. Redeploy: `git push origin main` or `vercel --prod --force`

### Database Connection Failed

**Problem:** `Failed to connect to database` error in logs

**Solution:**
1. Verify `DATABASE_URL` format: `libsql://your-db.turso.io`
2. Confirm `TURSO_AUTH_TOKEN` is set in Vercel
3. Test locally with `.env` file
4. Restart deployment after updating variables

### Functions Timeout

**Problem:** `504 Function execution timeout`

**Solution:**
- Default timeout is 300 seconds
- Reduce PR analysis limit (default: 10)
- For longer analyses, upgrade Vercel Pro

---

## Success Checklist

- [ ] Environment variables added to Vercel (all 4)
- [ ] Deployment successful (green checkmark in Vercel dashboard)
- [ ] `/api/health` endpoint returns 200 OK
- [ ] `/api/list-prs` returns cached PRs
- [ ] `/api/analyze-prs` processes analysis correctly
- [ ] GitHub Actions workflow updated
- [ ] `VERCEL_DEPLOYMENT_URL` secret added to GitHub
- [ ] GitHub Actions test run succeeds

---

## Next Steps

1. ✅ Add environment variables to Vercel (use script or dashboard)
2. ✅ Wait for deployment to complete (~2-3 min)
3. ✅ Test API routes manually
4. ✅ Update GitHub Actions workflow
5. ✅ Test GitHub Actions with manual trigger
6. ✅ Monitor logs in Vercel dashboard

---

## Support

- **Vercel Docs:** [vercel.com/docs](https://vercel.com/docs)
- **Turso Docs:** [turso.tech/docs](https://turso.tech/docs)
- **OpenRouter Docs:** [openrouter.ai/docs](https://openrouter.ai/docs)
- **Mastra Docs:** [mastra.ai/docs](https://mastra.ai/docs)
