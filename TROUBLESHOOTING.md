# Troubleshooting Guide

Common issues and solutions for Angular PR Explainer.

---

## 🔧 Environment & Setup Issues

### "OPENROUTER_API_KEY is not defined"

**Cause:** Missing or empty API key in `.env` file.

**Solution:**
```bash
# 1. Check if .env file exists
ls -la .env

# 2. Verify it has the key
grep OPENROUTER_API_KEY .env

# 3. If missing, add it
echo "OPENROUTER_API_KEY=sk-or-v1-your-actual-key" >> .env

# 4. Validate
yarn validate-env
```

**Prevention:** Always copy `.env.example` to `.env` and fill in all required variables.

---

### "Invalid OpenRouter API key"

**Cause:** API key is invalid, expired, or has insufficient quota.

**Solution:**
```bash
# 1. Check your API key at https://openrouter.ai
# 2. Verify it starts with "sk-or-v1-"
# 3. Check you have credits: https://openrouter.ai/account/general

# 4. Try a test call
curl https://openrouter.ai/api/v1/models \
  -H "Authorization: Bearer sk-or-v1-your-key"

# 5. If still failing, generate new key at https://openrouter.ai/keys
```

**Prevention:** Test API key immediately after getting it.

---

### "DATABASE_URL path is not writable"

**Cause:** Database file cannot be created due to permissions or bad path.

**Solution:**
```bash
# 1. Check current directory
pwd

# 2. Verify you can write here
touch test-write.txt
rm test-write.txt

# 3. Check existing database
ls -la mastra-pr-cache.db

# 4. Try clearing it
rm -f mastra-pr-cache.db

# 5. Use absolute path instead
# In .env:
DATABASE_URL=file:/absolute/path/to/mastra-pr-cache.db

# 6. Create directory if needed
mkdir -p /path/to/database
chmod 755 /path/to/database
```

**Prevention:** Use absolute paths in production.

---

### "Module not found" or "Cannot find package"

**Cause:** Dependencies not installed or corrupted.

**Solution:**
```bash
# 1. Clear node_modules
rm -rf node_modules
rm yarn.lock

# 2. Reinstall
yarn install

# 3. Verify install
yarn --version
node --version

# 4. Rebuild if needed
yarn build
```

**Prevention:** Always run `yarn install` after pulling code changes.

---

## 🚀 Runtime Issues

### "Cannot parse environment variables"

**Cause:** Invalid values in `.env` file.

**Solution:**
```bash
# 1. Check syntax - each line should be KEY=VALUE
cat .env | grep -v "^#" | grep -v "^$"

# 2. Remove any quotes or special characters
# ✅ OPENROUTER_API_KEY=sk-or-v1-xxx
# ❌ OPENROUTER_API_KEY="sk-or-v1-xxx"

# 3. Fix invalid enum values
# Valid: openrouter/google/gemini-pro
# Valid: openrouter/openai/gpt-4-turbo
# Valid: openrouter/anthropic/claude-3-sonnet

# 4. Fix invalid URLs
# Valid: https://openrouter.ai/api/v1
# Invalid: http://... (must be https)

# 5. Validate
yarn validate-env
```

---

### "TypeError: Cannot read property 'X' of undefined"

**Cause:** Missing data structure or null reference.

**Solution:**
```bash
# 1. Enable debug logging
NODE_DEBUG=* yarn analyze 2>&1 | head -50

# 2. Check error stack trace
# Should show file and line number

# 3. Review the problematic code with type guards:
// ❌ Unsafe
const title = pr.title.toUpperCase()

// ✅ Safe
const title = pr?.title?.toUpperCase() ?? 'Unknown'

# 4. Run with strict mode
yarn lint  # TypeScript type checking
```

---

### "Database is locked"

**Cause:** Multiple processes accessing database simultaneously or unclosed connection.

**Solution:**
```bash
# 1. Stop all running processes
pkill -f "yarn analyze"
pkill -f "node"

# 2. Wait 5 seconds
sleep 5

# 3. Check for lock files
ls -la mastra-pr-cache.db*

# 4. Clear cache and retry
yarn clear-cache
yarn analyze

# 5. If persistent, reset database
rm -f mastra-pr-cache.db
yarn analyze
```

**Prevention:** Don't run multiple analyses simultaneously.

---

## 🌐 GitHub Integration Issues

### "Failed to fetch PR list from GitHub"

**Cause:** Network issue, GitHub rate limiting, or invalid repository.

**Solution:**
```bash
# 1. Check repository name
grep GITHUB_REPO .env
# Should be: angular/angular

# 2. Test GitHub is accessible
curl https://github.com/angular/angular/pulls 2>&1 | head -20

# 3. Check rate limiting
curl -i https://github.com/angular/angular/pulls | grep "X-RateLimit"

# 4. Wait if rate limited (15 min for web scraping)
sleep 900

# 5. Use VPN if GitHub is blocked
# (Check your network/firewall settings)

# 6. Verify you're on a stable internet connection
ping github.com
```

**Prevention:** 
- Use caching - only refetch when necessary
- Implement retry logic with exponential backoff
- Monitor rate limits

---

### "Invalid PR filter results"

**Cause:** GITHUB_PR_FILTER doesn't match any PRs.

**Solution:**
```bash
# 1. Check current filter
grep GITHUB_PR_FILTER .env
# Default: feat

# 2. Valid filters are:
# - feat (features)
# - fix (bug fixes)
# - docs (documentation)
# - perf (performance)
# - refactor
# - test
# - chore

# 3. Try different filter
sed -i 's/GITHUB_PR_FILTER=.*/GITHUB_PR_FILTER=fix/' .env

# 4. Run analysis
yarn analyze

# 5. Check results
ls -la pr-reports/
cat pr-reports/angular-prs-*.md | head -20
```

---

### "PR description is 'Failed to fetch description'"

**Cause:** Cannot scrape PR page or description selector changed.

**Solution:**
```bash
# 1. Check if PR exists
curl https://github.com/angular/angular/pull/12345

# 2. Manually verify the PR loads
# Open in browser: https://github.com/angular/angular/pull/12345

# 3. If GitHub changed selectors, update the code
# File: src/lib/github.ts
# Line: 122-125 (description selectors)

# 4. As fallback, use PR title as description
# This is already implemented in code

# 5. Test with specific PR
yarn analyze --since "2025-01-14"
```

---

## 🤖 AI/LLM Issues

### "OpenRouter API returned 500 error"

**Cause:** OpenRouter service issue or model overload.

**Solution:**
```bash
# 1. Check OpenRouter status
# Visit: https://status.openrouter.io

# 2. Try different model
sed -i 's/OPENROUTER_MODEL=.*/OPENROUTER_MODEL=openrouter\/openai\/gpt-4-turbo/' .env

# 3. Wait 5-10 minutes and retry
sleep 600
yarn analyze

# 4. Check rate limits
curl https://openrouter.ai/api/v1/models \
  -H "Authorization: Bearer $OPENROUTER_API_KEY"

# 5. Report issue if persistent
# https://openrouter.ai/support
```

---

### "Model response is empty or invalid JSON"

**Cause:** LLM returned malformed response or parsing failed.

**Solution:**
```bash
# 1. Enable debug logging
NODE_DEBUG=* yarn analyze 2>&1 | grep -i "response\|error"

# 2. Try with simpler model (faster, less complex)
OPENROUTER_MODEL=openrouter/google/gemini-pro yarn analyze

# 3. Check prompt in code
# File: src/mastra/agents/pr-analyzer.ts
# Verify system prompt is valid

# 4. Validate response parsing
# File: src/lib/formatter.ts
# Check JSON parsing logic

# 5. If recurring, file issue with logs
```

---

### "Analysis is slow or times out"

**Cause:** Large number of PRs or slow LLM model.

**Solution:**
```bash
# 1. Reduce number of PRs analyzed
yarn analyze --limit 5

# 2. Use faster model
OPENROUTER_MODEL=openrouter/google/gemini-pro yarn analyze

# 3. Increase timeout in code
# File: src/lib/github.ts line 26
# Change: timeout: 30000 → timeout: 60000

# 4. Analyze in parallel
# Consider using async.mapLimit() or Promise.all with batching

# 5. Profile performance
time yarn analyze
```

---

## 📊 Output Issues

### "No output files generated"

**Cause:** Analysis completed but files not saved.

**Solution:**
```bash
# 1. Check output directory
ls -la pr-reports/

# 2. Verify directory exists
mkdir -p pr-reports

# 3. Check directory permissions
chmod 755 pr-reports

# 4. Verify OUTPUT_DIR setting
grep OUTPUT_DIR .env
# Should be: ./pr-reports

# 5. Check if analysis actually ran
yarn analyze --since "2025-01-01" 2>&1 | tail -20

# 6. Verify formatters are enabled
grep ENABLE pr-reports
# Both should be true
```

---

### "Markdown file has formatting issues"

**Cause:** Invalid markdown syntax in generated content.

**Solution:**
```bash
# 1. Validate markdown
# Use: https://markdownlint.com

# 2. Check common issues
cat pr-reports/angular-prs-*.md | grep -E "\[|\]|\(|\)" | head -5

# 3. Common issues to fix:
# - Missing closing brackets: [text
# - Unescaped characters: [text]
# - Invalid links: [text](url) must have valid url

# 4. View raw file
cat -A pr-reports/angular-prs-*.md | head -20

# 5. Regenerate
rm pr-reports/angular-prs-*.md
yarn analyze
```

---

### "JSON output is malformed"

**Cause:** Invalid JSON in generated file.

**Solution:**
```bash
# 1. Validate JSON
jq . pr-reports/angular-prs-*.json 2>&1 | head -20

# 2. Check for common issues:
# - Trailing commas: { "key": value, }
# - Single quotes instead of double: {'key': 'value'}
# - Unescaped newlines in strings

# 3. Find the error location
jq . pr-reports/angular-prs-*.json 2>&1 | grep -i "error"

# 4. Pretty print for debugging
jq '.' pr-reports/angular-prs-*.json | less

# 5. Regenerate
rm pr-reports/angular-prs-*.json
yarn analyze
```

---

## 🔄 GitHub Actions Issues

### "Workflow failed on schedule"

**Cause:** Secret not configured or workflow file is invalid.

**Solution:**
```bash
# 1. Check if secret is added
# Go to: Repo → Settings → Secrets → Actions
# Should see: OPENROUTER_API_KEY

# 2. Verify it's correct
# (Can't see value, but should exist)

# 3. Check workflow file syntax
# File: .github/workflows/analyze-prs.yml

# 4. Test locally first
yarn validate-env
yarn analyze

# 5. Check workflow logs
# Go to: Actions → Run name → Logs
# Look for error details

# 6. Manually trigger
# Click: Run workflow → Run workflow
```

---

### "Workflow has insufficient permissions"

**Cause:** OPENROUTER_API_KEY secret not configured.

**Solution:**
```bash
# 1. Add secret to repository
# Go to Settings → Secrets and variables → Actions
# New repository secret:
#   Name: OPENROUTER_API_KEY
#   Value: sk-or-v1-your-key

# 2. Wait 1-2 minutes for change to propagate

# 3. Manually trigger workflow
# Actions → Analyze Angular PRs → Run workflow

# 4. Check logs for success
```

---

### "Commit push failed"

**Cause:** Authentication issue or branch protection.

**Solution:**
```bash
# 1. Verify GitHub token is valid
# Go to: Settings → Developer settings → Personal access tokens

# 2. Check branch protection rules
# Repo Settings → Branches → Branch protection rules

# 3. Ensure workflow has write permissions
# Check .github/workflows/analyze-prs.yml:
# permissions:
#   contents: write

# 4. Run workflow manually with clear cache
# Actions → Run workflow → Clear cache option (if available)

# 5. Check workflow logs for git error details
```

---

## 📝 Testing & Development Issues

### "Tests fail with 'cannot find module'"

**Cause:** TypeScript path mapping or import issues.

**Solution:**
```bash
# 1. Check tsconfig.json paths
cat tsconfig.json | grep -A 5 '"paths"'

# 2. Rebuild modules
yarn build

# 3. Clear test cache
yarn test --clearCache

# 4. Reinstall dependencies
rm -rf node_modules
yarn install

# 5. Run single test with explicit path
yarn test src/__tests__/env.test.ts
```

---

### "Type errors on yarn build"

**Cause:** TypeScript strict mode violations.

**Solution:**
```bash
# 1. See all errors
yarn lint

# 2. Common issues:
# - Implicit 'any' type
# - Null/undefined not handled
# - Missing type annotations
# - Unsafe type casts

# 3. Fix types
# Add explicit types or use type guards

# 4. Example fix:
// Before (error)
const value = data.property

// After (fixed)
const value: string | undefined = data?.property
if (value) {
  // use value
}

# 5. Rebuild
yarn build
```

---

### "Tests timeout or hang"

**Cause:** Async operations not completing or infinite loops.

**Solution:**
```bash
# 1. Increase test timeout
// In test file
it('slow test', async () => {
  // test code
}, 10000) // 10 second timeout

# 2. Check for unresolved promises
# Ensure all async operations complete

# 3. Run specific test in isolation
yarn test src/__tests__/github.test.ts

# 4. Check for memory leaks
# Monitor process: top, Activity Monitor, etc.

# 5. Review test code for blocking operations
```

---

## 📞 Getting Help

### When to Escalate

If you've tried the above solutions and still have issues:

1. **Gather information:**
   ```bash
   # Collect debug info
   node --version
   yarn --version
   cat .env (without API keys!)
   yarn lint 2>&1
   yarn test 2>&1
   yarn analyze 2>&1 | tail -50
   ```

2. **Check existing issues:**
   - Search GitHub Issues
   - Check GitHub Discussions

3. **Create detailed issue:**
   - Include error message (full stacktrace)
   - Include environment (OS, Node version)
   - Include steps to reproduce
   - Include debug output
   - Don't include API keys!

4. **Ask in discussions:**
   - GitHub Discussions
   - Mastra community
   - OpenRouter support

---

## 🔐 Security

### Protecting Your API Key

```bash
# ✅ DO:
# 1. Use .env (git-ignored)
OPENROUTER_API_KEY=sk-or-v1-...

# 2. Use GitHub Actions secrets
# Settings → Secrets → OPENROUTER_API_KEY

# 3. Rotate keys periodically
# https://openrouter.ai/keys

# ❌ DON'T:
# 1. Commit .env to git
# 2. Share API key in issues
# 3. Use same key across projects
# 4. Leave key in logs
```

---

**Last Updated:** January 15, 2025  
**Need more help?** Open an issue on GitHub!
