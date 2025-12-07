# Codebase Architecture Understanding

## Current Architecture Overview

### Package Manager: **Yarn** (not npm)
- Uses `yarn` for dependency management
- Lock file: `yarn.lock`

### Build System: **Mastra**
- Uses Mastra CLI for building serverless applications
- Build output: `.mastra/output/` directory
- Mastra bundles the entire application including APIs
- Build command: `yarn build` (runs `mastra build`)

### Project Structure
```
src/
├── config/
│   └── env.ts                      # Zod-validated environment variables
├── mastra/
│   ├── agents/
│   │   ├── pr-analyzer.ts          # PR analysis with OpenRouter (generateText)
│   │   └── weather-agent.ts        # Example agent
│   ├── tools/
│   │   └── github-pr-fetcher.ts    # GitHub scraping tool
│   ├── workflows/
│   │   └── pr-analysis-workflow.ts # Orchestrates: fetch → analyze → store → format
│   ├── scorers/
│   └── index.ts                    # Mastra instance configuration
├── api/
│   ├── analyze-prs.ts              # POST /api/analyze-prs handler
│   ├── list-prs.ts                 # GET /api/list-prs handler
│   └── health.ts                   # GET /api/health handler
├── lib/
│   ├── github.ts                   # GitHub web scraping (Cheerio)
│   ├── storage.ts                  # LibSQL database operations
│   └── markdown.ts                 # Markdown formatting
├── storage/
│   └── schema.ts                   # Database schema
├── cli/
│   └── ...                         # CLI commands
└── workflows/
    └── pr-analysis-workflow.ts     # Standalone workflow

public/
├── index.html                      # Static frontend
├── css/style.css
└── js/app.js

.mastra/
├── output/                         # Built serverless functions & static files
└── .build/                         # Build artifacts

.github/
└── workflows/
    └── analyze-prs.yml             # GitHub Actions cron job

vercel.json                         # Vercel deployment config
package.json                        # Uses yarn as packageManager
```

---

## Key Components

### 1. **Mastra Instance** (`src/mastra/index.ts`)
```typescript
export const mastra = new Mastra({
  storage: new LibSQLStore({ client: dbClient }),
  bundler: { externals: ['axios', 'cheerio'] },
})
```
- **Not using:** VercelDeployer (removed due to compatibility issues)
- **Storage:** LibSQL with Turso cloud database
- **Externals:** Prevents bundling large dependencies

### 2. **API Routes** (`src/api/`)
- **Architecture:** Handler functions exported as `POST(req)` or `GET(req)`
- **Mastra-aware:** Each handler imports and uses the mastra instance
- **Serverless-ready:** Works with Vercel serverless functions
- **Pattern:** 
  ```typescript
  export async function POST(req: Request) {
    // Handle request
    return new Response(JSON.stringify(result), { ... })
  }
  ```

### 3. **Workflow** (`src/workflows/pr-analysis-workflow.ts`)
- **Pattern:** Independent workflow for orchestrating PR analysis
- **Steps:** Fetch → Analyze (parallel) → Store → Format
- **Used by:** GitHub Actions CLI and can be used by API handlers
- **Concurrency:** Batch processing with CONCURRENCY_LIMIT=3

### 4. **Frontend** (`public/`)
- **Type:** Static HTML/CSS/JavaScript
- **Served by:** Mastra build output (copied to `.mastra/output`)
- **API communication:** Calls `/api/` endpoints

### 5. **Environment Configuration** (`src/config/env.ts`)
- **Validation:** Zod schema with defaults
- **Used everywhere:** Imported across the codebase
- **Required vars:**
  - `OPENROUTER_API_KEY`
  - `DATABASE_URL` (Turso)
  - `TURSO_AUTH_TOKEN`
  - Optional: `OPENROUTER_MODEL` (defaults to gemini-pro)

### 6. **Database** (`src/lib/storage.ts`)
- **Type:** LibSQL with Turso cloud backend
- **Access:** Helper functions like `getPRById()`, `upsertPR()`, `getAllPRs()`
- **Connection:** Uses `@libsql/client` with Turso auth token

---

## Build & Deployment Flow

### Local Development
```bash
yarn dev      # mastra dev - runs local dev server
```

### Production Build
```bash
yarn build    # mastra build
```
**Output:** `.mastra/output/` containing:
- Bundled serverless functions
- Static assets (public/)
- node_modules
- Ready to deploy to Vercel

### Vercel Deployment
**Config file:** `vercel.json`
```json
{
  "buildCommand": "yarn build",      // Uses yarn!
  "outputDirectory": ".mastra/output",
  "env": {
    "DATABASE_URL": "@database_url",
    "TURSO_AUTH_TOKEN": "@turso_auth_token",
    "OPENROUTER_API_KEY": "@openrouter_api_key"
  }
}
```

---

## Current Dependencies & Versions

### Core Dependencies
- `@mastra/core@^0.24.6` - Core framework
- `@mastra/libsql@^0.16.3` - LibSQL storage
- `@mastra/deployer-vercel@^1.0.0-beta.1` - **INSTALLED** (but not used in Mastra config)

### AI/LLM
- `ai@^3.0.0` - Vercel AI SDK (used in pr-analyzer.ts)
- `axios@^1.6.0` - HTTP client
- `cheerio@^1.0.0-rc.12` - HTML parsing

### Type Safety
- `typescript@^5.9.3`
- `zod@^4` - Validation

### Testing
- `vitest@^4.0.14`

---

## Architecture Patterns

### 1. **Tool Pattern** (GitHub PR Fetcher)
```typescript
export const githubPRFetcherTool = createTool({
  id: 'github-pr-fetcher',
  execute: async (input) => { ... }
})
```
- Mastra tool for reusable, composable functions
- Used in workflows and API handlers

### 2. **Agent Pattern** (PR Analyzer)
```typescript
export async function analyzePR(prId, title, description, ...): Promise<...> {
  // Uses generateText from 'ai' SDK
  // Direct OpenRouter API calls (not Mastra agent)
  // Returns validated result
}
```
- Simple function-based analyzer
- Uses `ai@3.0.0` package
- No Mastra agent abstraction

### 3. **Workflow Pattern**
```typescript
export async function executePRAnalysisWorkflow(input): Promise<output> {
  // Step 1: Fetch
  // Step 2: Analyze (parallel batches)
  // Step 3: Store
  // Step 4: Format
}
```
- Orchestration of multiple components
- Error handling with fallbacks
- Metadata tracking

### 4. **API Handler Pattern** (Vercel Serverless)
```typescript
export async function POST(req: Request) {
  // Parse & validate input
  // Execute tool/workflow
  // Return JSON response
}
```
- Standard Web API Request/Response
- No framework-specific routing needed

---

## Key Design Decisions

### ✅ What's Working
1. **Mastra build system** - Cleanly bundles APIs + static files
2. **Zod validation** - Type-safe environment and request handling
3. **LibSQL + Turso** - Cloud-based, serverless-friendly database
4. **Workflow orchestration** - Clear separation of concerns
5. **GitHub Actions** - Existing cron scheduling

### ⚠️ Current State
1. **@mastra/deployer-vercel** - Installed in package.json but NOT used in `src/mastra/index.ts`
2. **API handlers** - Mastra builds them as serverless functions
3. **Frontend** - Static files copied by Mastra build
4. **vercel.json** - Uses `yarn build` but npm-compatible

---

## Integration Points for Vercel Deployer

If we want to use `@mastra/deployer-vercel`, we would:

1. **Update** `src/mastra/index.ts`:
   ```typescript
   import { VercelDeployer } from '@mastra/deployer-vercel'
   
   export const mastra = new Mastra({
     storage: new LibSQLStore({ ... }),
     deployer: new VercelDeployer({
       maxDuration: 300,
       memory: 1024,
     }),
   })
   ```

2. **Update** build command to NOT use `vercel.json` directly
   - Deployer handles Vercel config generation

3. **Risk:** The dependency has version conflicts with current `@mastra/core@0.24.6`

---

## Recommendations for VercelDeployer Integration

### Current Issues
- `@mastra/deployer-vercel@^1.0.0-beta.1` requires `@mastra/core@>=1.0.0-0`
- Project uses `@mastra/core@^0.24.6`
- Version mismatch causes build failures

### Options
1. **Keep current setup** (recommended)
   - Use `vercel.json` + Mastra build
   - Works, no version conflicts
   - Manual Vercel config management

2. **Upgrade Mastra to v1.x** (requires testing)
   - Full Mastra v1 ecosystem
   - Deployer integration
   - More changes needed

3. **Remove VercelDeployer** from dependencies
   - Stay with current stable setup
   - No unused dependencies

---

## Consistency Rules to Follow

### Naming Conventions
- Handlers: `POST(req)`, `GET(req)` in `/src/api/`
- Tools: `createTool()` in `/src/mastra/tools/`
- Agents: Function-based in `/src/mastra/agents/`
- Workflows: `async function execute...Workflow()`

### Import Patterns
- Relative imports for project code: `import { ... } from '../path.js'`
- Always use `.js` extension in imports (ES modules)
- Centralized env through: `import { env } from '../config/env.js'`

### Error Handling
- Try-catch with console.log tags: `[Component] Message`
- Return graceful API responses with error details
- Validate with Zod before processing

### Package Manager
- Use `yarn` consistently
- Never mix `npm` and `yarn`
- Lock file: `yarn.lock`

---

**Summary:** The codebase is a well-structured Mastra application with clear separation between API handlers, tools, workflows, and configuration. The @mastra/deployer-vercel is installed but not currently integrated. The existing vercel.json + yarn build approach works without version conflicts.
