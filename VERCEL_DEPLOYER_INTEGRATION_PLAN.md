# Vercel Deployer Integration Plan

## Current Status

### Package Installed
✅ `@mastra/deployer-vercel@^1.0.0-beta.1` is in `package.json`

### Not Used In Code
❌ `src/mastra/index.ts` does NOT import or configure VercelDeployer
❌ Deployment currently relies on `vercel.json` + `yarn build`

### Dependency Conflict Status
⚠️ Version mismatch exists:
- Project: `@mastra/core@^0.24.6` (stable)
- Deployer requires: `@mastra/core@>=1.0.0-0` (beta/future)

---

## Two Viable Approaches

### Approach A: Keep Current Setup (Recommended for Now) ✅

**Status:** Already working
**Build:** `vercel.json` + `yarn build` → `.mastra/output/`
**Deployment:** Vercel reads `.mastra/output` as built application

**Advantages:**
- ✅ Zero version conflicts
- ✅ No breaking changes needed
- ✅ Proven, stable setup
- ✅ Complete control over Vercel config
- ✅ Works with yarn package manager

**Disadvantages:**
- ❌ Manual Vercel config management
- ❌ Unused dependency in package.json
- ❌ Not using latest Mastra features

**Action if choosing this approach:**
```bash
# Option 1: Remove the unused package
yarn remove @mastra/deployer-vercel

# Option 2: Keep it for future use (upgrade path)
# No action needed, but document why it's there
```

---

### Approach B: Full VercelDeployer Integration (Requires Testing)

**Goal:** Use native Mastra Vercel deployer for automated deployment config

**Changes needed:**

1. **Update Mastra versions to v1.x** (breaking changes likely)
   ```bash
   yarn upgrade @mastra/core @mastra/libsql @mastra/memory --latest
   ```

2. **Update** `src/mastra/index.ts`:
   ```typescript
   import { VercelDeployer } from '@mastra/deployer-vercel'
   
   export const mastra = new Mastra({
     storage: new LibSQLStore({ ... }),
     deployer: new VercelDeployer({
       maxDuration: 300,
       memory: 1024,
       regions: ['sfo1', 'iad1'],
     }),
   })
   ```

3. **Update** `vercel.json` (may be auto-generated):
   ```json
   {
     "buildCommand": "yarn build",
     "outputDirectory": ".mastra/output"
     // Deployer may override other settings
   }
   ```

4. **Test thoroughly:**
   ```bash
   yarn build
   yarn dev
   # Deploy to Vercel staging and test
   ```

**Advantages:**
- ✅ Official Mastra-Vercel integration
- ✅ Better long-term maintenance
- ✅ Potential performance optimizations
- ✅ No manual config management

**Disadvantages:**
- ❌ Version conflicts to resolve
- ❌ Potential breaking changes in API handlers
- ❌ Requires testing all functionality
- ❌ May need to update dependencies across project

**Risk Level:** MEDIUM

---

## Recommendation

### 🎯 Recommended: **Approach A (Current Setup)**

**Reason:**
The current setup with `vercel.json` + `yarn build` is:
1. **Proven to work** - Already building successfully
2. **Compatible** - No version conflicts
3. **Simple** - No breaking changes needed
4. **Maintainable** - Clear control flow

### When to Consider Approach B
- When `@mastra/deployer-vercel` reaches stable v1.0.0
- When you upgrade to Mastra v1.x ecosystem anyway
- When Vercel integration features become critical
- After testing in a separate branch/environment

---

## Action Items

### ✅ If Sticking with Current Approach A

1. **Clean up unused dependency** (optional):
   ```bash
   yarn remove @mastra/deployer-vercel
   ```

2. **Document why** vercel.json is preferred:
   - Add comment to vercel.json explaining manual config
   - Reference this document

3. **Current deployment flow** already works:
   ```
   git push → Vercel detects vercel.json
            → Runs: yarn build
            → Uses: .mastra/output/
            → Deploys to Vercel serverless
   ```

### 🔧 If Experimenting with Approach B

1. **Create a feature branch:**
   ```bash
   git checkout -b feature/vercel-deployer-integration
   ```

2. **Pin specific versions first:**
   ```bash
   # Check what versions work together
   npm view @mastra/deployer-vercel@latest peer dependencies
   ```

3. **Update package.json with compatible versions**

4. **Test extensively:**
   - Local build: `yarn build`
   - Dev server: `yarn dev`
   - Test all API routes
   - Test static frontend
   - Test database connection

5. **If successful:** Merge to main
   **If issues:** Revert and stick with Approach A

---

## Current Working Configuration

### Build Process
```
yarn build
  ↓
mastra build (reads src/)
  ↓
Bundles:
  - API handlers from src/api/
  - Static assets from public/
  - Dependencies bundled smartly
  ↓
Output: .mastra/output/
  ├── index.mjs (main entry)
  ├── functions/ (API routes)
  ├── public/ (static files)
  ├── node_modules/
  └── package.json
```

### Vercel Deployment
```
vercel.json specifies:
  - buildCommand: yarn build
  - outputDirectory: .mastra/output
  - env variables injection
  - function configuration (maxDuration, memory)
  ↓
Vercel runs build
  ↓
Deploys .mastra/output/ as serverless app
```

### No Changes Needed
- ✅ API handlers work as-is
- ✅ Frontend serves correctly
- ✅ Database connects to Turso
- ✅ Environment variables passed correctly

---

## Summary

| Aspect | Approach A | Approach B |
|--------|-----------|-----------|
| **Effort** | Minimal | Moderate-High |
| **Risk** | None | Medium |
| **Version Conflicts** | None | Must resolve |
| **Works Now** | ✅ Yes | ❌ No (needs work) |
| **Future-proof** | ⚠️ OK | ✅ Better |
| **Recommendation** | 🎯 RECOMMENDED | Later (v1.0 stable) |

---

## Next Steps

**Choose:**

1. **Use Approach A** (Recommended)
   - No code changes needed
   - Just document the decision
   - Optional: `yarn remove @mastra/deployer-vercel`

2. **Explore Approach B**
   - Create feature branch
   - Attempt integration
   - Report findings

**Please advise which approach you'd like to proceed with.**
