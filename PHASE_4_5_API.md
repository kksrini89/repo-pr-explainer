# Phase 4 & 5 API Reference

## Phase 4: Agent & Workflow

### PR Analyzer Agent

**File:** `src/mastra/agents/pr-analyzer.ts`

#### Function: `analyzePR()`

Analyzes a single Angular PR using OpenRouter LLM.

```typescript
import { analyzePR } from './src/mastra/agents/pr-analyzer.js'

const result = await analyzePR(
  'pr-123',                           // prId
  'feat: improve hydration',          // title
  'This PR implements...',            // description
  'https://github.com/angular/angular/pull/123', // url
  'author-name'                       // author
)

// Returns:
{
  prId: 'pr-123',
  executiveSummary: '...',
  technicalDetails: ['...', '...'],
  impactStatement: '...',
  socialMedia: {
    twitter: '...',     // < 280 chars
    linkedin: '...'     // professional, 5-7 sentences
  }
}
```

**Parameters:**
- `prId` (string): PR identifier
- `title` (string): PR title
- `description` (string): PR description/body
- `url` (string): Full GitHub PR URL
- `author` (string): PR author username

**Returns:** `PRAnalysisResult` - Analyzed PR with summaries and social content

---

### PR Analysis Workflow

**File:** `src/workflows/pr-analysis-workflow.ts`

#### Function: `executePRAnalysisWorkflow()`

Orchestrates complete PR analysis pipeline: fetch → analyze → store → format.

```typescript
import { executePRAnalysisWorkflow, prAnalysisInputSchema } from './src/workflows/pr-analysis-workflow.js'

const input = {
  since: new Date('2025-01-01'),  // Optional: fetch PRs since this date
  limit: 10,                      // Maximum PRs to analyze
  format: 'markdown'              // Output format: 'json' | 'markdown'
}

const output = await executePRAnalysisWorkflow(input)

// Returns:
{
  prs: [
    {
      id: 'pr-123',
      title: '...',
      url: '...',
      author: '...',
      status: 'merged',
      executiveSummary: '...',
      technicalDetails: ['...'],
      impactStatement: '...',
      socialMedia: {
        twitter: '...',
        linkedin: '...'
      },
      analyzedAt: '2025-01-15T10:30:00Z'
    },
    // ... more PRs
  ],
  metadata: {
    totalAnalyzed: 5,
    cached: 2,
    new: 3,
    generatedAt: '2025-01-15T10:30:00Z',
    format: 'markdown'
  }
}
```

**Workflow Steps:**
1. **Fetch:** GitHub PR fetcher tool retrieves Angular PRs
2. **Analyze:** LLM analyzes each PR (3 concurrent)
3. **Store:** Results saved to database with version tracking
4. **Format:** Output formatted with metadata

---

## Phase 5: Output Formatters

### Markdown Formatting

**File:** `src/lib/markdown.ts`

#### Function: `formatMarkdownReport()`

Generates professional markdown report grouped by PR status.

```typescript
import { formatMarkdownReport } from './src/lib/markdown.js'
import { executePRAnalysisWorkflow } from './src/workflows/pr-analysis-workflow.js'

const workflowOutput = await executePRAnalysisWorkflow({ limit: 10 })
const markdown = formatMarkdownReport(workflowOutput)

// Output:
// # Angular Framework Updates - 2025-01-15
//
// ## 📊 Summary
// - Total PRs Analyzed: 5
// - Cached PRs: 2
// - New PRs: 3
//
// ## ✅ Merged PRs (3)
// ### [Title](url)
// **Author:** @name | **Status:** merged
// **Executive Summary:** ...
// **Technical Details:** - ...
// **Impact on Developers:** ...
// **Social Media Angles:**
// _Twitter:_ ...
// _LinkedIn:_ ...
```

#### Function: `formatMarkdownForSocialMedia()`

Validates and formats social media content for a PR.

```typescript
import { formatMarkdownForSocialMedia } from './src/lib/markdown.js'

const social = formatMarkdownForSocialMedia(prData)
// Returns:
{
  twitter: '🚀 New feature! [URL]',  // Guaranteed < 280 chars
  linkedin: 'Exciting...[URL]'        // Professional + URL
}
```

---

### File Formatting & Storage

**File:** `src/lib/formatter.ts`

#### Function: `formatToJSON()`

Converts analysis output to JSON string.

```typescript
import { formatToJSON } from './src/lib/formatter.js'

const jsonString = formatToJSON(workflowOutput)
// Returns: JSON string with full analysis data
```

#### Function: `formatToMarkdown()`

Converts analysis output to markdown string.

```typescript
import { formatToMarkdown } from './src/lib/formatter.js'

const mdString = formatToMarkdown(workflowOutput)
// Returns: Markdown report string
```

#### Function: `saveFormattedOutput()`

Saves formatted output to disk with timestamped filenames.

```typescript
import { saveFormattedOutput } from './src/lib/formatter.js'

const result = await saveFormattedOutput(
  'json',                  // format: 'json' | 'markdown'
  jsonContent,            // formatted content string
  './pr-reports'          // output directory
)

// Returns:
{
  timestamped: './pr-reports/angular-prs-2025-01-15.json',
  latest: './pr-reports/latest.json'
}
```

#### Function: `formatAndSave()`

Batch formatter - saves multiple formats at once.

```typescript
import { formatAndSave } from './src/lib/formatter.js'

const files = await formatAndSave(
  workflowOutput,
  './pr-reports',
  ['json', 'markdown']  // formats to save
)

// Returns:
{
  json: {
    timestamped: './pr-reports/angular-prs-2025-01-15.json',
    latest: './pr-reports/latest.json'
  },
  markdown: {
    timestamped: './pr-reports/angular-prs-2025-01-15.md',
    latest: './pr-reports/latest.md'
  }
}
```

#### Function: `generateSocialMediaReport()`

Creates social-media-focused output (Twitter + LinkedIn only).

```typescript
import { generateSocialMediaReport } from './src/lib/formatter.js'

const socialReport = generateSocialMediaReport(workflowOutput)
// Returns: String with per-PR social media content
```

---

### Logging Utility

**File:** `src/lib/logger.ts`

#### Function: `createLogger()`

Creates a context-based logger instance.

```typescript
import { createLogger, logger } from './src/lib/logger.js'

// Create with context
const prLogger = createLogger('PRAnalyzer')

prLogger.info('Starting analysis')
prLogger.warn('Slow response from API', { duration: '5s' })
prLogger.error('Failed to fetch PR', error, { prId: 'pr-123' })
prLogger.debug('Response data', { size: 1024 })

// Use global logger
logger.info('Application started')

// Output format:
// [2025-01-15T10:30:00Z] [INFO] [PRAnalyzer] Starting analysis
// [2025-01-15T10:30:01Z] [WARN] [PRAnalyzer] Slow response from API | {"duration":"5s"}
// [2025-01-15T10:30:02Z] [ERROR] [PRAnalyzer] Failed to fetch PR | {"error":"...","stack":"...","prId":"pr-123"}
```

---

## Complete Workflow Example

```typescript
import { executePRAnalysisWorkflow } from './src/workflows/pr-analysis-workflow.js'
import { formatAndSave } from './src/lib/formatter.js'
import { createLogger } from './src/lib/logger.js'

const logger = createLogger('Main')

async function analyzeAngularPRs() {
  try {
    logger.info('Starting Angular PR analysis')

    // Execute workflow
    const analysis = await executePRAnalysisWorkflow({
      limit: 10,
      format: 'markdown'
    })

    logger.info(`Analyzed ${analysis.metadata.totalAnalyzed} PRs`)

    // Save outputs
    const files = await formatAndSave(
      analysis,
      './pr-reports',
      ['json', 'markdown']
    )

    logger.info('Saved reports', files)
    return files
  } catch (error) {
    logger.error('Analysis failed', error)
    throw error
  }
}

// Run
await analyzeAngularPRs()
```

---

## Type Exports

All types are exported from their respective files:

```typescript
// Agent types
import type { PRAnalysisResult } from './src/mastra/agents/pr-analyzer.js'

// Workflow types
import type { PRAnalysisInput, PRAnalysisOutput } from './src/workflows/pr-analysis-workflow.js'

// All Zod schemas available for validation
import { prAnalysisInputSchema, prAnalysisOutputSchema } from './src/workflows/pr-analysis-workflow.js'
import { analyzeOutputSchema } from './src/mastra/agents/pr-analyzer.js'
```

---

## Environment Variables

Ensure these are set for proper operation:

```env
# Required
OPENROUTER_API_KEY=your_key_here
DATABASE_URL=file:./mastra-pr-cache.db

# Optional (defaults shown)
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_MODEL=openrouter/google/gemini-pro
GITHUB_REPO=angular/angular
OUTPUT_DIR=./pr-reports
NODE_ENV=development
```

---

## Error Handling

All functions include comprehensive error handling:

- **analyzePR()**: Returns fallback content on LLM error
- **executePRAnalysisWorkflow()**: Continues on individual PR failures
- **saveFormattedOutput()**: Creates directory if missing
- **Logger**: Silent on missing context, safe for all data types

For production use, wrap calls in try-catch blocks.
