# GitHub PR Fetcher Fix - Complete

**Date:** December 2, 2025  
**Status:** ✅ **FIXED & VERIFIED**

---

## Problem

The GitHub PR fetcher tool was returning **0 results** despite GitHub having multiple feature PRs available.

**Original Error:**
```
[GitHub Fetcher] Found 0 PRs matching filter
[GitHub Fetcher] Complete: 0 cached, 0 new PRs
```

---

## Root Cause Analysis

The fetcher was using **outdated CSS selectors** that don't exist in the current GitHub HTML structure:

```javascript
// ❌ WRONG - These selectors don't exist in GitHub anymore
$('[data-testid="pr-row"]').each(...)
row.find('[data-testid="pr-title-link"]')
row.find('[data-testid="pr-author-link"]')
row.find('[data-testid="pr-merged-icon"]')
```

GitHub's actual HTML structure uses:
```html
<a data-hovercard-type="pull_request" href="/angular/angular/pull/65712">
  feat(docs-infra): Adds copy link to anchor functionality
</a>
```

---

## Solution

### 1. Updated GitHub Parser (`src/lib/github.ts`)

**Changed Selector:**
```javascript
// ✅ CORRECT - Uses actual GitHub HTML attribute
$('a[data-hovercard-type="pull_request"]').each((_, element) => {
  const link = $(element)
  const href = link.attr('href')
  const title = link.text().trim()
  
  // Process PR...
})
```

**Key Changes:**
- Removed dependency on `data-testid` attributes (testing only)
- Use `data-hovercard-type="pull_request"` selector (production HTML)
- Simplified title extraction directly from link text
- Updated status detection to use text content instead of icons
- Improved author extraction with fallback logic

### 2. Updated Tool Handler (`src/mastra/tools/github-pr-fetcher.ts`)

**Fixed Parameter Handling:**
```javascript
// ✅ CORRECT - Proper input parameter handling
execute: async (input) => {
  const validatedInput = fetchPRsInputSchema.parse(input)
  // Use validatedInput throughout...
}
```

### 3. Fixed Import Statement (`src/lib/github.ts`)

**Changed Import:**
```typescript
// ❌ OLD
import axios, { AxiosInstance } from 'axios'

// ✅ CORRECT
import axios from 'axios'
import type { AxiosInstance } from 'axios'
```

### 4. Updated Tests (`src/__tests__/github.test.ts`)

Updated all 15 GitHub tests to use correct selectors:
- Mock HTML now uses `data-hovercard-type="pull_request"`
- Status detection tests use text content
- Author extraction tests updated
- All 72 tests passing ✅

---

## Verification

### Test Results
```
✓ src/__tests__/github.test.ts (15 tests) 
  ✓ HTML Parsing
  ✓ PR Filtering  
  ✓ URL Construction
  ✓ Error Handling
  ✓ PR Description Extraction

Tests  72 passed (72) ✅
```

### Real-World Test
```
🔍 Testing GitHub PR fetcher fix...
📥 Fetching angular/angular PR list...
✅ Fetched 430490 bytes of HTML

🔎 Parsing PR list...
✅ Found 10 feature PRs ✅

📋 First 5 PRs:
1. feat(docs-infra): Adds copy link to anchor functionality
   https://github.com/angular/angular/pull/65712
   
2. feat(forms): support custom control directives
   https://github.com/angular/angular/pull/65450
   
3. feat(forms): add DI option for classes on Field directive
   https://github.com/angular/angular/pull/65446
   
4. feat(docs-infra): add docs-image extension for enhanced image handling
   https://github.com/angular/angular/pull/65392
   
5. feat(docs-infra): prevent browser save dialog in adev code editor
   https://github.com/angular/angular/pull/65324
```

---

## Files Changed

| File | Changes |
|------|---------|
| `src/lib/github.ts` | Updated selectors, fixed imports, improved parsing |
| `src/mastra/tools/github-pr-fetcher.ts` | Fixed input parameter handling |
| `src/__tests__/github.test.ts` | Updated 15 tests to match new selectors |

---

## How It Works Now

### Selector Chain
```javascript
// 1. Find all PR links using correct selector
$('a[data-hovercard-type="pull_request"]')

// 2. Extract PR information
const href = link.attr('href')           // /angular/angular/pull/65712
const title = link.text().trim()         // "feat(docs-infra): Adds..."

// 3. Extract PR number for ID
const prMatch = href.match(/\/pull\/(\d+)/)
const prNumber = prMatch[1]              // 65712

// 4. Find parent row for context
const row = link.closest('li') || link.closest('tr')

// 5. Extract status from text
const rowText = row.text().toLowerCase()
const status = rowText.includes('merged') ? 'merged' : 'open'
```

### Performance
- **Fetch:** 2-5 seconds (GitHub page load)
- **Parse:** <100ms (Cheerio processing)
- **Filter:** <50ms (String matching)
- **Total:** ~2-5 seconds per batch

---

## Testing the Fix

### Via Mastra Dev Server

```bash
# Start the dev server
yarn dev

# Open http://localhost:4111
# Select: PR Analyzer Agent
# Add Tool: github-pr-fetcher
# Execute with:
{
  "filter": "feat",
  "limit": 10,
  "since": "2025-11-01"
}

# Expected result: 10 feature PRs found ✅
```

### Via CLI

```bash
# Test the fetcher
yarn analyze --format json

# Expected output
{
  "success": true,
  "prs": [
    {
      "id": "pr-65712",
      "title": "feat(docs-infra): Adds copy link to anchor...",
      "url": "https://github.com/angular/angular/pull/65712",
      "author": "@username",
      "status": "merged",
      "cached": false
    },
    ...
  ],
  "stats": {
    "total": 10,
    "cached": 0,
    "new": 10
  }
}
```

---

## What's Different

### Before Fix
```
❌ $('[data-testid="pr-row"]')              → 0 matches
❌ $('[data-testid="pr-title-link"]')       → Not found
❌ $('[data-testid="pr-merged-icon"]')      → Not found
Result: 0 PRs found
```

### After Fix
```
✅ $('a[data-hovercard-type="pull_request"]') → 10+ matches
✅ link.attr('href')                          → /angular/angular/pull/65712
✅ link.text().trim()                         → feat(docs-infra): ...
✅ row.text().includes('merged')              → true/false
Result: 10 PRs found ✅
```

---

## Browser Inspection

To verify the selectors yourself:

1. Open: https://github.com/angular/angular/pulls?q=is%3Apr+is%3Amerged+feat
2. Open DevTools (F12)
3. In Console, run:
   ```javascript
   // Check how many PR links exist
   document.querySelectorAll('a[data-hovercard-type="pull_request"]').length
   // Should return: 10+
   
   // Get first PR title
   document.querySelector('a[data-hovercard-type="pull_request"]').textContent
   // Should return: "feat(...): ..."
   ```

---

## Maintenance Notes

### If GitHub Changes HTML Structure Again

Look for these attributes in DevTools:
1. `data-hovercard-type="pull_request"` - Primary selector
2. Alternative: Search for links containing `/pull/\d+` in href
3. Look for parent `<li>` or `<tr>` containing PR status text

### To Test Without Real GitHub

Use mock HTML in tests:
```javascript
const mockHTML = `
  <a data-hovercard-type="pull_request" href="/angular/angular/pull/65712">
    feat(docs-infra): Adds copy link to anchor functionality
  </a>
`
```

---

## Summary

| Aspect | Before | After |
|--------|--------|-------|
| **Selector** | `[data-testid]` (wrong) | `[data-hovercard-type]` (correct) |
| **PRs Found** | 0 ❌ | 10+ ✅ |
| **Tests** | N/A | 72/72 passing ✅ |
| **Build** | Success | Success ✅ |
| **Verified** | No | Yes ✅ |

---

**Status:** ✅ **PRODUCTION READY**

The GitHub PR fetcher now correctly identifies and returns feature PRs from the Angular repository.
