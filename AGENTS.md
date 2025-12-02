# Angular PR Explainer - Mastra Agent Implementation Plan

> Rewriting feature_search_agent (Google ADK) using Mastra AI Agent Framework with OpenRouter models.

## 📋 Project Overview

**Purpose:** Analyze Angular GitHub PRs, generate summaries for developers and technical writers.

**Target Users:** Developers & Technical Writers

**Delivery:** Cron-based GitHub Action, markdown & JSON outputs

**Stack:** Mastra + OpenRouter + LibSQL + GitHub Actions

---

## 🏗️ Architecture

```
angular-pr-explainer/
├── src/
│   ├── config/
│   │   └── env.ts                      # Zod-validated environment variables
│   ├── mastra/
│   │   ├── agents/
│   │   │   └── pr-analyzer.ts          # Main agent using OpenRouter
│   │   ├── tools/
│   │   │   └── github-pr-fetcher.ts    # Fetches & caches Angular PRs
│   │   └── index.ts                     # Mastra instance config
│   ├── workflows/
│   │   └── pr-analysis-workflow.ts     # Explicit workflow for PR analysis
│   ├── storage/
│   │   └── schema.ts                    # DB schema for PR cache
│   ├── lib/
│   │   ├── github.ts                    # GitHub scraping logic
│   │   ├── storage.ts                   # Storage layer helpers
│   │   └── markdown.ts                  # Markdown formatting utils
│   └── index.ts                         # CLI entry point
├── .github/
│   └── workflows/
│       └── analyze-prs.yml              # GitHub Action cron trigger
├── .env.example
├── tsconfig.json
├── package.json
└── README.md
```

---

## 🔐 Environment Configuration (NEW)

### Zod Validation Schema

**File:** `src/config/env.ts`

```typescript
import { z } from 'zod'

const envSchema = z.object({
  // OpenRouter API Configuration
  OPENROUTER_API_KEY: z.string().min(1, 'OPENROUTER_API_KEY is required'),
  OPENROUTER_BASE_URL: z.string().url().default('https://openrouter.ai/api/v1'),
  OPENROUTER_MODEL: z.enum([
    'openrouter/openai/gpt-4-turbo',
    'openrouter/google/gemini-pro',
    'openrouter/anthropic/claude-3-sonnet'
  ]).default('openrouter/google/gemini-pro'),

  // Mastra Storage
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required').default('file:./mastra-pr-cache.db'),

  // GitHub Configuration
  GITHUB_REPO: z.string().default('angular/angular'),
  GITHUB_PR_FILTER: z.string().default('feat'),

  // Output Configuration
  OUTPUT_DIR: z.string().default('./pr-reports'),
  ENABLE_MARKDOWN_OUTPUT: z.enum(['true', 'false']).transform(v => v === 'true').default('true'),
  ENABLE_JSON_OUTPUT: z.enum(['true', 'false']).transform(v => v === 'true').default('true'),

  // Node environment
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
})

export type EnvConfig = z.infer<typeof envSchema>

export const env = envSchema.parse(process.env)
```

### .env.example

```env
# OpenRouter API Configuration
OPENROUTER_API_KEY=your_openrouter_key_here
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_MODEL=openrouter/google/gemini-pro

# Mastra Storage
DATABASE_URL=file:./mastra-pr-cache.db

# GitHub Configuration
GITHUB_REPO=angular/angular
GITHUB_PR_FILTER=feat

# Output Configuration
OUTPUT_DIR=./pr-reports
ENABLE_MARKDOWN_OUTPUT=true
ENABLE_JSON_OUTPUT=true

# Node Environment
NODE_ENV=development
```

---

## 📦 Dependencies

```json
{
  "dependencies": {
    "@mastra/core": "^0.24.6",
    "@mastra/libsql": "^0.16.3",
    "@mastra/memory": "^0.15.12",
    "@ai-sdk/openrouter": "^0.0.20",
    "ai": "^4.3.0",
    "axios": "^1.6.0",
    "cheerio": "^1.0.0-rc.12",
    "zod": "^3.22.0",
    "dotenv": "^16.3.1"
  }
}
```

---

## 🎯 Implementation Phases

### Phase 1: Setup & Configuration (30 min)
- [ ] Add dependencies to package.json
- [ ] Create `src/config/env.ts` with Zod validation
- [ ] Create `.env.example` with all required variables
- [ ] Setup `.env` locally
- [ ] Create directory structure

**Verification:** `node -e "import('./src/config/env.ts')"`

---

### Phase 2: Storage Layer (30 min)
- [ ] Create Mastra LibSQL instance in `src/mastra/index.ts`
- [ ] Define PR cache schema (`src/storage/schema.ts`)
- [ ] Create storage helpers (`src/lib/storage.ts`)
- [ ] Test DB initialization

**Verification:** Database file created at `mastra-pr-cache.db`

---

### Phase 3: GitHub Fetcher Tool (1 hour)
- [ ] Implement GitHub scraping (`src/lib/github.ts`)
  - Fetch PR list from GitHub
  - Parse with Cheerio
  - Filter by "feat" keyword
  - Extract PR metadata
- [ ] Create Mastra tool (`src/mastra/tools/github-pr-fetcher.ts`)
  - Input validation (filter, limit, since)
  - Cache lookup
  - Fetch descriptions for new PRs
  - Store in Mastra DB
  - Return structured PR data

**Verification:** `yarn test:tool:github-fetcher`

---

### Phase 4: Agent & Workflow (1 hour)
- [ ] Create PR Analyzer Agent (`src/mastra/agents/pr-analyzer.ts`)
  - Model: OpenRouter (with fallback strategy)
  - Instructions for analysis
  - Register tools
- [ ] Create Analysis Workflow (`src/workflows/pr-analysis-workflow.ts`)
  - Step 1: Fetch PRs
  - Step 2: Analyze each PR
  - Step 3: Format output
  - Step 4: Store results

**Verification:** `yarn test:workflow:pr-analysis`

---

### Phase 5: Output Formatters (45 min)
- [ ] Markdown formatter (`src/lib/markdown.ts`)
  - Generate PR summary blocks
  - Add social media angles
  - Format with proper headers
- [ ] JSON formatter (built-in)
  - Structured output for integrations

**Verification:** Output files generated in `pr-reports/`

---

### Phase 6: GitHub Actions Setup (45 min)
- [ ] Create `.github/workflows/analyze-prs.yml`
  - Cron schedule (Mon & Fri 9 AM UTC)
  - Install dependencies
  - Run analysis
  - Commit & push results
  - Optional webhook notification

**Verification:** Workflow runs on schedule

---

### Phase 7: CLI Interface (30 min)
- [ ] Create entry point (`src/index.ts`)
- [ ] Add CLI commands to package.json
  - `yarn analyze` - Run analysis
  - `yarn analyze --since "2025-01-01"` - Custom date
  - `yarn analyze --format json` - JSON only
  - `yarn analyze --format markdown` - Markdown only
  - `yarn list-cached` - Show cached PRs
  - `yarn clear-cache` - Clear database

**Verification:** `yarn analyze` works end-to-end

---

### Phase 8: Testing & Polish (1 hour)
- [ ] Integration tests
- [ ] Error handling & logging
- [ ] README with setup instructions
- [ ] Docker setup (optional)

---

## 🔧 Key Implementation Details

### Environment Validation
- **When:** On application startup (src/index.ts)
- **Behavior:** Parse and validate all env vars with Zod
- **On Error:** Clear error message showing missing/invalid variables
- **Type Safety:** `EnvConfig` type exported for usage throughout app

### Storage Strategy
- **Cache Hit:** Return cached PR description (skip GitHub fetch)
- **Cache Miss:** Fetch new PR, store in DB
- **Incremental:** Only analyze PRs since last run
- **Query:** Filter by date range, status, author

### Model Selection (OpenRouter)
| Model | Cost | Speed | Quality |
|-------|------|-------|---------|
| **gemini-pro** | $0.0005/1k | ⚡⚡⚡ | ⭐⭐⭐ |
| **claude-3-sonnet** | $0.003/1k | ⚡⚡ | ⭐⭐⭐⭐ |
| **gpt-4-turbo** | $0.01/1k | ⚡ | ⭐⭐⭐⭐⭐ |

**Default:** Gemini Pro (fast + cost-effective)

### Error Handling
```typescript
// Graceful degradation chain:
1. Try: Cached PR description → Use cached
2. Try: Fetch from GitHub → Store + use
3. Try: Use LLM analysis → Store result
4. Fall back: Simple formatting (title + URL)
5. Log: All errors for debugging
```

---

## 📊 OpenRouter Model Options

### Best Quality (Premium)
```
openrouter/openai/gpt-4-turbo
- Superior technical analysis
- Better PR impact assessment
- Cost: $0.02/1k tokens input
- Use for: Detailed technical writing
```

### Best Value (Recommended)
```
openrouter/google/gemini-pro
- Fast processing
- Excellent summaries
- Cost: $0.0005/1k tokens input
- Use for: Daily analysis runs
```

### Balanced
```
openrouter/anthropic/claude-3-sonnet
- Great analysis quality
- Good balance of speed/cost
- Cost: $0.003/1k tokens input
- Use for: Critical PR analysis
```

---

## 🚀 Execution Workflow

```
GitHub Action Trigger (Cron)
    ↓
Validate Environment (.env)
    ↓
Initialize Mastra + Storage
    ↓
Fetch Angular PRs from GitHub
    ↓
Check Mastra Cache for PRs
    ↓
For each new PR:
  → Fetch description from GitHub
  → Store in Mastra DB
  → Send to OpenRouter LLM for analysis
  → Generate summary + social angles
    ↓
Format Output (Markdown + JSON)
    ↓
Store in pr-reports/
    ↓
Commit & Push to repo
    ↓
Optional: Notify webhook (blog/CMS)
```

---

## 📝 Output Format Examples

### Markdown (`pr-reports/angular-prs-2025-01-15.md`)
```markdown
# Angular Framework Updates - 2025-01-15

Generated by Angular PR Explainer | [View all reports](../README.md)

## 📊 Summary
- **Total PRs Analyzed:** 5
- **New Features:** 3
- **Bug Fixes:** 2
- **Generated:** 2025-01-15 10:30 UTC

---

## ✨ New Features (3 PRs)

### 1. [feat: implement experimental hydration improvements](https://github.com/angular/angular/pull/...)
**Author:** @username | **Status:** Merged | **Date:** 2025-01-14

**Executive Summary:**
This PR enhances Angular's server-side rendering with improved hydration, reducing hydration mismatch errors and improving performance.

**Technical Details:**
- Implements selective hydration strategy
- Reduces DOM mismatches by 40%
- New API: `provideHydrationConfig()`

**Impact on Developers:**
SSR applications will see improved stability and performance with fewer hydration issues. No breaking changes.

**Social Media Angles:**

*Twitter:*
🚀 Angular improves SSR hydration with new selective hydration strategy! Fewer hydration mismatches, better performance. #Angular #WebDev

*LinkedIn:*
Excited to share Angular's latest enhancement: improved server-side rendering with selective hydration. This reduces hydration mismatch errors and improves performance for SSR applications. Better stability for enterprise Angular apps! 🎉

---

## 🐛 Bug Fixes (2 PRs)
...
```

### JSON (`pr-reports/angular-prs-2025-01-15.json`)
```json
{
  "metadata": {
    "generatedAt": "2025-01-15T10:30:00Z",
    "repository": "angular/angular",
    "filterCriteria": { "query": "feat", "limit": 10 },
    "totalAnalyzed": 5,
    "cached": 2,
    "new": 3
  },
  "prs": [
    {
      "id": "pr-54321",
      "title": "feat: implement experimental hydration improvements",
      "url": "https://github.com/angular/angular/pull/54321",
      "author": "username",
      "status": "merged",
      "date": "2025-01-14",
      "executiveSummary": "...",
      "technicalDetails": ["..."],
      "impactStatement": "...",
      "socialMedia": {
        "twitter": "...",
        "linkedin": "..."
      }
    }
  ]
}
```

---

## 🔌 GitHub Actions Configuration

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
      
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      
      - name: Install dependencies
        run: yarn install --frozen-lockfile
      
      - name: Build project
        run: yarn build
      
      - name: Run PR Analysis
        env:
          OPENROUTER_API_KEY: ${{ secrets.OPENROUTER_API_KEY }}
          DATABASE_URL: file:./mastra-pr-cache.db
          OUTPUT_DIR: ./pr-reports
        run: yarn analyze
      
      - name: Commit & Push Results
        run: |
          git config user.name "Angular PR Bot"
          git config user.email "bot@example.com"
          git add pr-reports/
          git diff-index --quiet HEAD || git commit -m "chore: update PR analysis - $(date +%Y-%m-%d)"
          git push
      
      - name: Notify Webhook (Optional)
        if: ${{ secrets.WEBHOOK_URL }}
        run: |
          curl -X POST ${{ secrets.WEBHOOK_URL }} \
            -H "Content-Type: application/json" \
            -d @pr-reports/latest.json
```

---

## 📋 CLI Commands

```bash
# Main analysis command
yarn analyze

# Analyze PRs since specific date
yarn analyze --since "2025-01-01"

# Generate only JSON output
yarn analyze --format json

# Generate only Markdown output
yarn analyze --format markdown

# List all cached PRs
yarn list-cached

# List PRs with filters
yarn list-cached --since "2025-01-01" --status merged

# Clear all cached data
yarn clear-cache

# Validate environment setup
yarn validate-env
```

---

## ✅ Testing Checklist

### Phase 1-2: Setup
- [ ] Env validation works with valid .env
- [ ] Env validation fails with missing keys
- [ ] Database initializes at correct path
- [ ] Type checking passes (`tsc --noEmit`)

### Phase 3: GitHub Fetcher
- [ ] Fetches PR list from GitHub
- [ ] Filters by "feat" keyword correctly
- [ ] Caches PR descriptions
- [ ] Returns cached data on second run
- [ ] Handles GitHub downtime gracefully

### Phase 4: Agent & Workflow
- [ ] Agent initializes with OpenRouter
- [ ] Workflow executes all steps
- [ ] Tool results flow between steps
- [ ] Error handling works

### Phase 5: Output
- [ ] Markdown file generated
- [ ] JSON file generated
- [ ] Output directory created
- [ ] Files contain correct data

### Phase 6: GitHub Actions
- [ ] Workflow file validates
- [ ] Secrets configured
- [ ] Cron triggers correctly
- [ ] Results committed to repo

### Phase 7: CLI
- [ ] `yarn analyze` works end-to-end
- [ ] Flags parsed correctly
- [ ] Output written to disk

---

## 🚨 Known Considerations

1. **Rate Limiting:** GitHub web scraping is rate-limited. Cache mitigates this.
2. **OpenRouter Keys:** Ensure valid API key with sufficient quota
3. **Database Path:** Use absolute paths in production
4. **GitHub Actions Secret:** Add `OPENROUTER_API_KEY` to repo secrets
5. **Time Zone:** All timestamps in UTC

---

## 🔄 Version Bumps

- Mastra: `^0.24.6`
- Node: `>=22.13.0`
- TypeScript: `^5.9.3`
- Zod: `^3.22.0`

---

## 📞 Support & Issues

For environment validation errors, check:
- `OPENROUTER_API_KEY` is set and valid
- `DATABASE_URL` path is writable
- Node version matches `engines.node` in package.json


## Git operations

### Commit Guidelines

Create a git commit with the staged changes, following these requirements:

**Commit Message Format:**
- Limit the first line (title) to 60 characters maximum
- Use a short prefix for readability with git log --oneline (do not use "fix:" or "feature:" prefixes)
- Use only lowercase letters for the commit title except when quoting symbols or known acronyms
- Address only one issue/topic per commit
- Use imperative mood (e.g. "make xyzzy do frotz" instead of "makes xyzzy do frotz")

**Commit Message Body:**
- Use the body to explain what your patch does and why it is useful
- Even for one-line fixes, the description may span multiple paragraphs
- Use proper English syntax, grammar and punctuation
- Write in imperative mood as if giving orders to the codebase

**Commit Trailers:**
- If fixing a ticket, use appropriate commit trailers
- If fixing a regression from another commit, add a "Fixes:" trailer with the commit id and title

Before creating the commit, run `git status` to show what will be committed, then create an appropriate commit message following the above guidelines.

---

**Last Updated:** 2025-01-15  
**Status:** Ready for Phase 1 Implementation  
**Owner:** Angular PR Explainer Team
