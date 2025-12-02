# Angular PR Explainer 🚀

Automated Angular GitHub PR analysis and documentation generation using Mastra AI Agent Framework with OpenRouter models. Generates summaries, technical analysis, and social media angles for Angular framework pull requests.

**Status:** Production Ready | **Maintained:** 2025

---

## ✨ Features

- 🤖 **AI-Powered Analysis**: Uses OpenRouter (Gemini, Claude, GPT-4) to analyze PRs
- 📦 **Multi-Output Formats**: Generates both Markdown and JSON reports
- ⚡ **Intelligent Caching**: LibSQL database caches PR data to minimize API calls
- 🔄 **Incremental Processing**: Only analyzes new or changed PRs
- 📅 **Scheduled Automation**: GitHub Actions cron-based PR analysis
- 📝 **Rich Documentation**: Executive summaries, technical details, and social media angles
- 🔐 **Type-Safe**: Full TypeScript with Zod validation
- 🧪 **Comprehensive Testing**: Unit & integration tests for all components
- 🛠️ **CLI Interface**: Full command-line tools for local development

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
│   │   └── schema.ts                    # Database schema for PR cache
│   ├── lib/
│   │   ├── github.ts                    # GitHub scraping & parsing logic
│   │   ├── storage.ts                   # Storage layer helpers
│   │   ├── markdown.ts                  # Markdown formatting utilities
│   │   ├── formatter.ts                 # JSON & output formatting
│   │   ├── logger.ts                    # Structured logging
│   │   └── github-pr-fetcher.ts         # GitHub integration helpers
│   ├── cli/
│   │   └── commands.ts                  # CLI command handlers
│   ├── utils/
│   │   └── spinner.ts                   # CLI spinner utilities
│   ├── __tests__/
│   │   ├── env.test.ts                  # Environment validation tests
│   │   ├── github.test.ts               # GitHub fetcher tests
│   │   ├── storage.test.ts              # Database layer tests
│   │   └── formatter.test.ts            # Output formatter tests
│   └── index.ts                         # CLI entry point
├── .github/
│   └── workflows/
│       └── analyze-prs.yml              # GitHub Action cron trigger
├── .env                                  # Local environment (git-ignored)
├── .env.example                          # Environment template
├── tsconfig.json                         # TypeScript configuration
├── package.json                          # Dependencies and scripts
├── README.md                             # This file
├── CONTRIBUTING.md                       # Contribution guidelines
├── TROUBLESHOOTING.md                    # Common issues & solutions
├── AGENTS.md                             # Implementation plan & architecture
└── yarn.lock                             # Locked dependencies
```

---

## 🚀 Quick Start (5 Steps)

### 1. Clone & Install
```bash
git clone https://github.com/yourusername/angular-pr-explainer.git
cd angular-pr-explainer
yarn install
```

### 2. Setup Environment
```bash
cp .env.example .env
# Edit .env and add your OPENROUTER_API_KEY
```

### 3. Validate Configuration
```bash
yarn validate-env
# Should output: ✓ Environment variables valid
```

### 4. Run First Analysis
```bash
yarn analyze
# Generates reports in ./pr-reports/
```

### 5. View Results
```bash
cat pr-reports/angular-prs-*.md
# or
cat pr-reports/angular-prs-*.json | jq .
```

---

## 📋 Installation & Setup

### Requirements

- **Node.js**: 22.13.0 or higher
- **Yarn**: 3.x or npm 9.x
- **OpenRouter API Key**: Get free at https://openrouter.ai
- **Git**: For version control (optional)

### Full Installation

```bash
# 1. Clone repository
git clone https://github.com/angular/angular-pr-explainer.git
cd angular-pr-explainer

# 2. Install dependencies
yarn install

# 3. Setup environment
cp .env.example .env

# 4. Edit .env with your values
# CRITICAL: Add your OPENROUTER_API_KEY
# nano .env  (or use your favorite editor)

# 5. Build TypeScript
yarn build

# 6. Verify setup
yarn validate-env
```

### Environment Configuration

**Required Variables:**
- `OPENROUTER_API_KEY` - Your OpenRouter API key (get at https://openrouter.ai)

**Optional Variables** (defaults provided):
- `OPENROUTER_MODEL` - AI model to use (default: `openrouter/google/gemini-pro`)
- `DATABASE_URL` - LibSQL database path (default: `file:./mastra-pr-cache.db`)
- `GITHUB_REPO` - GitHub repository (default: `angular/angular`)
- `GITHUB_PR_FILTER` - PR filter keyword (default: `feat`)
- `OUTPUT_DIR` - Output directory (default: `./pr-reports`)
- `ENABLE_MARKDOWN_OUTPUT` - Generate Markdown (default: `true`)
- `ENABLE_JSON_OUTPUT` - Generate JSON (default: `true`)
- `NODE_ENV` - Environment (default: `development`)

**Example .env file:**
```env
# OpenRouter API Configuration
OPENROUTER_API_KEY=sk-or-v1-your-actual-key-here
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

## 📖 CLI Commands Reference

### Main Commands

#### Analyze PRs
Fetches and analyzes recent Angular PRs, generates reports.
```bash
yarn analyze
# Options:
#   --since <date>    Only analyze PRs since date (ISO format)
#   --limit <num>     Limit analysis to N PRs
#   --format <type>   Output format: 'all', 'markdown', or 'json'

# Examples:
yarn analyze --since "2025-01-01" --limit 5
yarn analyze --format markdown
```

#### List Cached PRs
Shows all previously analyzed PRs in the database.
```bash
yarn list-cached
# Options:
#   --since <date>    Filter by date range
#   --status <type>   Filter by status (merged, open, draft)
#   --limit <num>     Show N PRs

# Examples:
yarn list-cached --status merged --limit 20
yarn list-cached --since "2025-01-01"
```

#### Clear Cache
Deletes all cached PR data from the database.
```bash
yarn clear-cache
# WARNING: This cannot be undone!
```

#### Validate Environment
Checks that all required environment variables are set correctly.
```bash
yarn validate-env
# Output:
# ✓ OPENROUTER_API_KEY: set and valid
# ✓ DATABASE_URL: file:./mastra-pr-cache.db
# ✓ All environment variables validated!
```

#### Help
Shows all available commands and options.
```bash
yarn help
```

### Development Commands

```bash
# Watch mode with hot reload
yarn dev

# Build TypeScript
yarn build

# Start production server
yarn start

# Type checking only (no build)
yarn lint

# Run tests
yarn test

# Run tests in watch mode
yarn test:watch

# Generate test coverage report
yarn test:coverage
```

---

## 📊 Output Examples

### Generated Files

Each analysis run creates timestamped files in `pr-reports/`:
- `angular-prs-2025-01-15.md` - Markdown report
- `angular-prs-2025-01-15.json` - JSON data
- `latest.md` - Symlink to most recent markdown report
- `latest.json` - Symlink to most recent JSON report

### Markdown Output

**File:** `pr-reports/angular-prs-2025-01-15.md`

```markdown
# Angular Framework Updates - 2025-01-15

Generated by Angular PR Explainer | [View All Reports](../README.md)

## 📊 Summary
- **Total PRs Analyzed:** 5
- **New Features:** 3
- **Bug Fixes:** 2
- **Analysis Date:** 2025-01-15 10:30 UTC

---

## ✨ New Features (3 PRs)

### 1. [feat: implement experimental hydration improvements](https://github.com/angular/angular/pull/54321)

**Metadata**
- **Author:** @username
- **Status:** Merged
- **Date:** 2025-01-14
- **PR:** [#54321](https://github.com/angular/angular/pull/54321)

**Executive Summary**
This PR enhances Angular's server-side rendering (SSR) with improved hydration strategies, reducing hydration mismatch errors by approximately 40% and improving overall performance for SSR applications.

**Technical Details**
- Implements selective hydration strategy
- Reduces DOM mismatches in SSR applications
- New API: `provideHydrationConfig()` with configuration options
- Backward compatible - no breaking changes
- Adds 15 new test cases for edge cases

**Impact for Developers**
SSR applications will see improved stability and performance with fewer hydration-related errors. No migration required for existing applications using the default SSR setup.

**Social Media Angles**

*Twitter (280 chars max):*
```
🚀 Angular improves SSR with selective hydration! 40% fewer hydration mismatches, better performance. New provideHydrationConfig() API. No breaking changes. #Angular #WebDevelopment
```

*LinkedIn (Professional):*
```
Excited to share Angular's latest enhancement to server-side rendering: improved selective hydration strategy. This reduces hydration mismatch errors and improves performance for SSR applications.

With no breaking changes, teams can adopt this improvement immediately. A great example of Angular's focus on production-grade DX! 🚀
```

---

## 🐛 Bug Fixes (2 PRs)

### 1. [fix: resolve zone.js memory leak in change detection](https://github.com/angular/angular/pull/54320)
...
```

### JSON Output

**File:** `pr-reports/angular-prs-2025-01-15.json`

```json
{
  "metadata": {
    "generatedAt": "2025-01-15T10:30:00Z",
    "repository": "angular/angular",
    "filterCriteria": {
      "query": "feat",
      "limit": 10
    },
    "totalAnalyzed": 5,
    "cached": 2,
    "new": 3,
    "analysisTimeMs": 8420
  },
  "summary": {
    "features": 3,
    "bugFixes": 2,
    "docs": 0,
    "breaking": 0
  },
  "prs": [
    {
      "id": "pr-54321",
      "title": "feat: implement experimental hydration improvements",
      "url": "https://github.com/angular/angular/pull/54321",
      "author": "username",
      "status": "merged",
      "mergedDate": "2025-01-14",
      "executiveSummary": "This PR enhances Angular's server-side rendering (SSR)...",
      "technicalDetails": [
        "Implements selective hydration strategy",
        "Reduces DOM mismatches by 40%",
        "New API: provideHydrationConfig()",
        "Backward compatible - no breaking changes"
      ],
      "impactStatement": "SSR applications will see improved stability...",
      "socialMedia": {
        "twitter": "🚀 Angular improves SSR with selective hydration...",
        "linkedin": "Excited to share Angular's latest enhancement..."
      },
      "cached": false,
      "analyzedAt": "2025-01-15T10:30:00Z"
    }
  ]
}
```

---

## 🔧 GitHub Actions Setup

### Add OpenRouter API Key Secret

1. Go to: Repository → Settings → Secrets and variables → Actions
2. Click "New repository secret"
3. Name: `OPENROUTER_API_KEY`
4. Value: Your OpenRouter API key from https://openrouter.ai
5. Click "Add secret"

### Verify Workflow File

The workflow file `.github/workflows/analyze-prs.yml` is already configured to:
- Run on schedule (Monday & Friday at 9 AM UTC)
- Install dependencies
- Run analysis
- Commit & push results
- Optionally notify webhooks

### Manual Trigger

To run the analysis manually:
1. Go to Repository → Actions → "Analyze Angular PRs"
2. Click "Run workflow" button
3. Select branch (usually `main`)
4. Click "Run workflow"

### Debugging Failed Workflows

If a workflow fails:
1. Click the failed run
2. Click "analyze" job
3. Expand step that failed
4. Check logs for errors
5. Common issues: invalid API key, network errors, database permission issues

---

## 🛠️ Development Workflow

### Local Development Setup

```bash
# 1. Install dependencies
yarn install

# 2. Create .env from template
cp .env.example .env

# 3. Add your OpenRouter API key to .env
# nano .env

# 4. Start development server with hot reload
yarn dev

# 5. In another terminal, run analysis
yarn analyze
```

### Testing

```bash
# Run all tests
yarn test

# Run specific test file
yarn test src/__tests__/github.test.ts

# Run tests in watch mode (auto-rerun on changes)
yarn test:watch

# Generate coverage report
yarn test:coverage
```

### Building for Production

```bash
# Type check and build
yarn build

# Check for lint issues
yarn lint

# Run tests before deploying
yarn test
```

### Project Structure

- **src/config/** - Environment validation and configuration
- **src/lib/** - Core utilities (GitHub, storage, formatting)
- **src/mastra/** - Mastra AI agent configuration and tools
- **src/workflows/** - Workflow definitions
- **src/cli/** - Command-line interface
- **src/__tests__/** - Unit and integration tests
- **src/storage/** - Database schema definitions
- **.github/workflows/** - GitHub Actions automation
- **pr-reports/** - Generated analysis reports (git-ignored)

---

## 🧪 Testing

### Test Coverage

This project includes comprehensive tests for all critical components:

- **Environment Tests** - Validates Zod configuration and defaults
- **GitHub Tests** - Tests PR fetching and parsing logic
- **Storage Tests** - Tests database operations and caching
- **Formatter Tests** - Tests output generation

### Running Tests

```bash
# All tests
yarn test

# Watch mode
yarn test:watch

# Coverage report
yarn test:coverage

# Specific file
yarn test src/__tests__/github.test.ts

# Specific test
yarn test -t "should parse PRs"
```

### Adding New Tests

Create test files in `src/__tests__/` with `.test.ts` extension:

```typescript
import { describe, it, expect } from 'vitest'
import { yourFunction } from '../lib/your-module'

describe('Your Module', () => {
  it('should do something', () => {
    const result = yourFunction('input')
    expect(result).toBe('expected')
  })
})
```

---

## 📦 Dependencies

### Production Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `@mastra/core` | ^0.24.6 | AI agent framework |
| `@mastra/libsql` | ^0.16.3 | Database integration |
| `@mastra/memory` | ^0.15.12 | Memory management |
| `ai` | ^3.0.0 | LLM model support |
| `axios` | ^1.6.0 | HTTP client |
| `cheerio` | ^1.0.0-rc.12 | HTML parsing |
| `zod` | ^4 | Type validation |
| `dotenv` | ^16.3.1 | Environment variables |
| `typescript` | ^5.9.3 | Type system |

### Development Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `vitest` | ^latest | Test runner |
| `@vitest/ui` | ^latest | Test UI |
| `ts-node` | ^10.9.2 | TypeScript execution |
| `mastra` | ^0.18.6 | CLI tools |

---

## 🚨 Troubleshooting

For detailed troubleshooting, see [TROUBLESHOOTING.md](./TROUBLESHOOTING.md).

### Quick Fixes

**"OPENROUTER_API_KEY is not defined"**
```bash
# Add your key to .env
echo "OPENROUTER_API_KEY=sk-or-v1-your-key" >> .env
```

**"Database initialization failed"**
```bash
# Clear database and retry
rm -f mastra-pr-cache.db
yarn analyze
```

**"TypeScript compilation errors"**
```bash
# Check for type errors
yarn lint

# Rebuild
yarn build
```

---

## 🤝 Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for detailed contribution guidelines.

### Quick Contributing Steps

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Make changes and test: `yarn test`
4. Commit with clear message: `git commit -m 'feat: add amazing feature'`
5. Push to branch: `git push origin feature/amazing-feature`
6. Open Pull Request with description

---

## 🗺️ Roadmap

### Current Features (v1.0)
- ✅ PR fetching and caching
- ✅ OpenRouter AI analysis
- ✅ Markdown/JSON output
- ✅ GitHub Actions automation
- ✅ CLI interface
- ✅ Comprehensive testing

### Planned Features (v1.1)
- [ ] Web dashboard for reports
- [ ] Email notifications
- [ ] Slack webhook integration
- [ ] Custom analysis prompts
- [ ] Multi-repo support
- [ ] Historical trends analysis
- [ ] PR impact metrics
- [ ] Performance analytics

### Future Ideas (v2.0)
- [ ] Browser extension
- [ ] Mobile app
- [ ] API server
- [ ] Team collaboration features
- [ ] Custom model training
- [ ] Plugin system

---

## 📄 License

MIT License - See LICENSE file for details

---

## 🙋 Support & Community

- **Issues**: Report bugs on GitHub Issues
- **Discussions**: Ask questions on GitHub Discussions
- **Documentation**: Read [AGENTS.md](./AGENTS.md) for architecture details
- **Contributing**: See [CONTRIBUTING.md](./CONTRIBUTING.md)

---

## 🔗 Resources

- [OpenRouter Documentation](https://openrouter.ai/docs)
- [Mastra Framework](https://mastra.ai/)
- [Angular Framework](https://angular.io/)
- [GitHub API Docs](https://docs.github.com/)
- [LibSQL Database](https://libsql.org/)

---

**Last Updated:** January 15, 2025  
**Maintained By:** Angular PR Explainer Team  
**Current Version:** 1.0.0  
**Status:** Production Ready ✅
