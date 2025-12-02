# Contributing to Angular PR Explainer

Thank you for your interest in contributing! This document provides guidelines and instructions for contributing to the project.

---

## 🚀 Development Setup

### Prerequisites
- Node.js 22.13.0 or higher
- Yarn 3.x or npm 9.x
- Git
- OpenRouter API key (for testing)

### Initial Setup

```bash
# 1. Clone the repository
git clone https://github.com/angular/angular-pr-explainer.git
cd angular-pr-explainer

# 2. Install dependencies
yarn install

# 3. Create development environment
cp .env.example .env

# 4. Add your OpenRouter API key
nano .env
# Set: OPENROUTER_API_KEY=your_key_here

# 5. Verify setup
yarn validate-env
yarn build
```

### Working with the Code

```bash
# Start development mode with hot reload
yarn dev

# Type checking only (no build)
yarn lint

# Build for production
yarn build
```

---

## 🧪 Testing Requirements

All contributions must include tests. We use Vitest for testing.

### Running Tests

```bash
# Run all tests
yarn test

# Run tests in watch mode
yarn test:watch

# Generate coverage report
yarn test:coverage

# Run specific test file
yarn test src/__tests__/env.test.ts
```

### Writing Tests

Test files should be placed in `src/__tests__/` with the naming pattern `*.test.ts`.

**Example test structure:**

```typescript
import { describe, it, expect } from 'vitest'
import { yourFunction } from '../lib/your-module'

describe('Your Module', () => {
  describe('Feature A', () => {
    it('should do something specific', () => {
      const result = yourFunction('input')
      expect(result).toBe('expected output')
    })

    it('should handle edge cases', () => {
      expect(() => yourFunction(null)).toThrow()
    })
  })

  describe('Feature B', () => {
    it('should work with valid data', () => {
      // Test implementation
    })
  })
})
```

### Test Coverage Expectations

- **New features**: 80%+ coverage
- **Bug fixes**: Tests that demonstrate the bug and verify the fix
- **Refactoring**: Maintain or improve existing coverage

---

## 📝 Code Style Guidelines

### TypeScript Standards

```typescript
// ✅ DO: Use explicit types
function analyzePR(pr: PRRecord): AnalysisResult {
  return processAnalysis(pr)
}

// ❌ DON'T: Use implicit `any` types
function analyzeData(data: any): any {
  return data
}
```

### Naming Conventions

- **Variables/Functions**: `camelCase` - `fetchPRList()`, `prTitle`
- **Constants**: `UPPER_SNAKE_CASE` - `DATABASE_URL`, `MAX_RETRIES`
- **Classes**: `PascalCase` - `GitHubFetcher`, `StorageManager`
- **Interfaces/Types**: `PascalCase` - `PRRecord`, `AnalysisResult`

### Comment Standards

```typescript
/**
 * Fetch PR list from GitHub
 * @param repo - Repository in format "owner/repo"
 * @param filter - Filter keyword (e.g., "feat")
 * @returns Array of parsed PRs
 * @throws Error if GitHub fetch fails
 */
export async function fetchPRList(
  repo: string,
  filter: string
): Promise<ParsedPR[]> {
  // Implementation
}
```

### File Organization

```typescript
// 1. Imports
import { z } from 'zod'
import type { PRRecord } from '../types'

// 2. Type definitions
interface GitHubResponse {
  // ...
}

// 3. Constants
const BASE_URL = 'https://github.com'
const TIMEOUT_MS = 30000

// 4. Main implementation
export class GitHubFetcher {
  // ...
}

// 5. Exports
export { GitHubFetcher }
```

### Error Handling

```typescript
// ✅ DO: Provide meaningful error messages
try {
  const response = await fetchData()
} catch (error) {
  throw new Error(
    `Failed to fetch PR data: ${error instanceof Error ? error.message : 'Unknown error'}`
  )
}

// ❌ DON'T: Silently ignore errors
try {
  await fetchData()
} catch (error) {
  // silent fail
}
```

### Logging

```typescript
// Use the logger module for structured logging
import { logger } from './lib/logger'

logger.info('Starting PR analysis', { repo, filter })
logger.warn('Rate limit approaching', { remaining: 100 })
logger.error('Failed to fetch PR', { error, prId })
```

---

## 🔄 Git Workflow

### Branch Naming

Use descriptive branch names:

```bash
# Features
git checkout -b feature/pr-impact-metrics
git checkout -b feature/webhook-notifications

# Bug fixes
git checkout -b fix/github-rate-limiting
git checkout -b fix/database-connection-leak

# Documentation
git checkout -b docs/setup-instructions
git checkout -b docs/api-reference

# Refactoring
git checkout -b refactor/storage-layer
git checkout -b refactor/error-handling
```

### Commit Message Format

Follow conventional commits:

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `test`: Tests
- `refactor`: Code refactoring
- `perf`: Performance improvement
- `ci`: CI/CD changes
- `chore`: Build/tooling changes

**Examples:**

```bash
# Feature
git commit -m "feat(pr-analyzer): add impact metrics scoring"

# Bug fix with body
git commit -m "fix(storage): prevent duplicate PR entries

Fixes issue where same PR would be inserted multiple times
due to missing unique constraint check."

# Documentation
git commit -m "docs(readme): add quick start section"

# Test
git commit -m "test(github): add PR parsing tests for draft status"
```

### Pull Request Process

1. **Create Feature Branch**
   ```bash
   git checkout -b feature/your-feature
   ```

2. **Make Changes**
   - Write code
   - Write tests
   - Update documentation

3. **Verify Everything Works**
   ```bash
   yarn lint      # Type checking
   yarn test      # Run tests
   yarn build     # Build project
   ```

4. **Commit Changes**
   ```bash
   git add .
   git commit -m "feat: your feature description"
   ```

5. **Push to Fork**
   ```bash
   git push origin feature/your-feature
   ```

6. **Open Pull Request**
   - Go to GitHub repository
   - Click "New Pull Request"
   - Select your branch
   - Fill in PR template (if provided)
   - Submit!

### PR Description Template

```markdown
## Description
Brief description of changes.

## Type of Change
- [ ] New feature
- [ ] Bug fix
- [ ] Documentation
- [ ] Refactoring

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] Manual testing performed

## Checklist
- [ ] Code follows style guidelines
- [ ] TypeScript compiles without errors
- [ ] All tests pass
- [ ] Documentation updated
- [ ] No breaking changes (or documented)

## Related Issues
Fixes #123
Related to #456
```

---

## 🏗️ Architecture Overview

### Directory Structure

```
src/
├── config/        # Environment and configuration
├── lib/           # Core utilities
├── mastra/        # AI agent framework integration
├── workflows/     # Workflow definitions
├── cli/           # Command-line interface
├── storage/       # Database schema
├── utils/         # Helper utilities
└── __tests__/     # Test files
```

### Module Responsibilities

- **config/env.ts** - Validates and provides environment variables
- **lib/github.ts** - GitHub API interactions and parsing
- **lib/storage.ts** - Database operations and queries
- **lib/formatter.ts** - Output formatting (JSON, Markdown)
- **mastra/agents/** - AI agent definitions
- **mastra/tools/** - Tool definitions for agents
- **workflows/** - Workflow orchestration

---

## 🎯 Adding a New Feature

### Example: Adding PR Impact Scoring

**Step 1: Create Interface**
```typescript
// src/types/impact.ts
export interface PRImpact {
  score: number
  category: 'critical' | 'major' | 'minor'
  reason: string
}
```

**Step 2: Add to PR Record**
```typescript
// src/storage/schema.ts
export interface PRRecord {
  // ... existing fields
  impact: PRImpact | null
}
```

**Step 3: Implement Scoring Logic**
```typescript
// src/lib/scoring.ts
export function calculateImpact(pr: PRRecord): PRImpact {
  // Implementation
}
```

**Step 4: Add Tests**
```typescript
// src/__tests__/scoring.test.ts
describe('Impact Scoring', () => {
  it('should calculate critical impact for breaking changes', () => {
    // Test implementation
  })
})
```

**Step 5: Update Formatter**
```typescript
// src/lib/formatter.ts
// Add impact to output
```

**Step 6: Document Feature**
- Update README.md
- Add to AGENTS.md if architectural change
- Update CLI help text

---

## 🐛 Reporting Bugs

### Bug Report Template

Use GitHub Issues with this template:

```markdown
## Description
Clear description of the bug.

## Steps to Reproduce
1. Step 1
2. Step 2
3. Step 3

## Expected Behavior
What should happen.

## Actual Behavior
What actually happens.

## Environment
- Node version: 22.13.0
- OS: macOS/Linux/Windows
- Branch: main/develop

## Error Message (if applicable)
```
error text here
```

## Additional Context
Any other relevant information.
```

---

## 📚 Documentation Guidelines

### README Updates

When adding features:
1. Update feature list
2. Add CLI command to reference section
3. Add example output
4. Update architecture diagram if needed

### Inline Documentation

```typescript
/**
 * Comprehensive JSDoc comment
 * @param param1 - Parameter description
 * @returns Return value description
 * @throws Error description
 * @example
 * const result = myFunction(input)
 */
```

### External Documentation

- **AGENTS.md** - High-level architecture
- **CONTRIBUTING.md** - Contribution guidelines (this file)
- **TROUBLESHOOTING.md** - Common issues and fixes
- **README.md** - User documentation

---

## 🔍 Code Review Checklist

Before submitting a PR, verify:

- [ ] Code compiles: `yarn build`
- [ ] No type errors: `yarn lint`
- [ ] Tests pass: `yarn test`
- [ ] Tests have good coverage
- [ ] Comments and JSDoc are present
- [ ] No console.log statements (use logger)
- [ ] Error handling is comprehensive
- [ ] No hardcoded values
- [ ] Environment variables used where needed
- [ ] Git history is clean
- [ ] Commit messages are descriptive
- [ ] PR description is clear

---

## 💡 Tips for Success

### Testing Tips
- Write tests for edge cases, not just happy path
- Use descriptive test names that explain the behavior
- Keep tests focused and isolated
- Mock external dependencies

### Code Tips
- Keep functions small and focused
- Avoid nested promises - use async/await
- Use type guards for runtime validation
- Handle errors gracefully

### Commit Tips
- Commit frequently with logical chunks
- Each commit should be atomic (working state)
- Write clear commit messages
- Rebase and squash if needed

---

## 🆘 Getting Help

- **Questions?** Open a discussion on GitHub
- **Stuck?** Post on GitHub Issues with detailed context
- **Need clarification?** Ask in PRs or issues
- **Want to discuss ideas?** Open a GitHub Discussion

---

## 📜 License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

## 🎉 Thank You!

Your contributions make Angular PR Explainer better for everyone. Thank you for taking the time to contribute!

Happy coding! 🚀
