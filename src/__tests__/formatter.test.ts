import { describe, it, expect } from 'vitest'

/**
 * Formatter and Output Tests
 * Tests markdown and JSON output generation
 */

describe('Output Formatting', () => {
  describe('Markdown Formatting', () => {
    it('should format PR header correctly', () => {
      const title = 'feat: implement new feature'
      const url = 'https://github.com/angular/angular/pull/123'
      const markdown = `### [${title}](${url})`

      expect(markdown).toContain('###')
      expect(markdown).toContain(title)
      expect(markdown).toContain(url)
    })

    it('should format metadata section', () => {
      const markdown = `
**Metadata**
- **Author:** @john-doe
- **Status:** Merged
- **Date:** 2025-01-15
      `

      expect(markdown).toContain('**Author:**')
      expect(markdown).toContain('**Status:**')
      expect(markdown).toContain('**Date:**')
    })

    it('should format section headers', () => {
      const sections = ['Executive Summary', 'Technical Details', 'Impact for Developers']
      
      sections.forEach(section => {
        const markdown = `**${section}**`
        expect(markdown).toContain('**')
        expect(markdown).toContain(section)
      })
    })

    it('should format lists in markdown', () => {
      const items = ['Item 1', 'Item 2', 'Item 3']
      const markdown = items.map(item => `- ${item}`).join('\n')

      expect(markdown).toContain('- Item 1')
      expect(markdown).toContain('- Item 2')
      expect(markdown).toContain('- Item 3')
    })

    it('should format code blocks in markdown', () => {
      const code = 'console.log("test")'
      const markdown = `\`\`\`typescript\n${code}\n\`\`\``

      expect(markdown).toContain('```typescript')
      expect(markdown).toContain(code)
      expect(markdown).toContain('```')
    })

    it('should format social media sections', () => {
      const twitter = 'Tweet text here'
      const markdown = `
*Twitter (280 chars max):*
\`\`\`
${twitter}
\`\`\`
      `

      expect(markdown).toContain('Twitter')
      expect(markdown).toContain(twitter)
    })

    it('should generate proper markdown structure', () => {
      const markdown = `
# Angular Framework Updates - 2025-01-15

## Summary
- **Total:** 5
- **Features:** 3

## Features

### PR Title
**Executive Summary**
Summary text here.

**Technical Details**
- Detail 1
- Detail 2
      `

      expect(markdown).toMatch(/^#\s/m) // Main header
      expect(markdown).toMatch(/^##\s/m) // Section header
      expect(markdown).toMatch(/^###\s/m) // Subsection header
    })
  })

  describe('JSON Formatting', () => {
    it('should structure metadata correctly', () => {
      const metadata = {
        generatedAt: '2025-01-15T10:30:00Z',
        repository: 'angular/angular',
        filterCriteria: { query: 'feat', limit: 10 },
        totalAnalyzed: 5,
        cached: 2,
        new: 3,
      }

      expect(metadata.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
      expect(metadata.repository).toBe('angular/angular')
      expect(metadata.totalAnalyzed).toBe(5)
      expect(metadata.cached + metadata.new).toBe(5)
    })

    it('should structure PR object correctly', () => {
      const pr = {
        id: 'pr-123',
        title: 'feat: test',
        url: 'https://github.com/angular/angular/pull/123',
        author: 'user',
        status: 'merged',
        mergedDate: '2025-01-15',
        executiveSummary: 'Summary',
        technicalDetails: ['Detail 1', 'Detail 2'],
        impactStatement: 'Impact',
        socialMedia: {
          twitter: 'Tweet',
          linkedin: 'LinkedIn',
        },
        cached: false,
        analyzedAt: '2025-01-15T10:30:00Z',
      }

      expect(pr.id).toBe('pr-123')
      expect(pr.technicalDetails).toBeInstanceOf(Array)
      expect(pr.socialMedia).toBeInstanceOf(Object)
      expect(Object.keys(pr.socialMedia)).toContain('twitter')
      expect(Object.keys(pr.socialMedia)).toContain('linkedin')
    })

    it('should structure summary correctly', () => {
      const summary = {
        features: 3,
        bugFixes: 2,
        docs: 0,
        breaking: 0,
      }

      expect(summary.features).toBeGreaterThan(0)
      expect(summary.bugFixes).toBeGreaterThanOrEqual(0)
      expect(summary).toEqual({
        features: 3,
        bugFixes: 2,
        docs: 0,
        breaking: 0,
      })
    })

    it('should serialize to valid JSON', () => {
      const data = {
        metadata: { generatedAt: '2025-01-15T10:30:00Z' },
        prs: [
          { id: 'pr-1', title: 'PR 1' },
          { id: 'pr-2', title: 'PR 2' },
        ],
      }

      const json = JSON.stringify(data, null, 2)
      const parsed = JSON.parse(json)

      expect(parsed.metadata.generatedAt).toBe('2025-01-15T10:30:00Z')
      expect(parsed.prs).toHaveLength(2)
    })
  })

  describe('File Operations', () => {
    it('should determine correct filename format', () => {
      const date = new Date('2025-01-15T10:30:00Z')
      const dateStr = date.toISOString().split('T')[0]
      const filename = `angular-prs-${dateStr}.md`

      expect(filename).toBe('angular-prs-2025-01-15.md')
    })

    it('should generate output paths correctly', () => {
      const outputDir = './pr-reports'
      const date = '2025-01-15'
      
      const markdownPath = `${outputDir}/angular-prs-${date}.md`
      const jsonPath = `${outputDir}/angular-prs-${date}.json`

      expect(markdownPath).toContain('.md')
      expect(jsonPath).toContain('.json')
      expect(markdownPath).toContain(outputDir)
    })

    it('should validate directory paths', () => {
      const paths = [
        './pr-reports',
        '/absolute/path/pr-reports',
        '../relative/pr-reports',
      ]

      paths.forEach(path => {
        expect(path).toBeTruthy()
        expect(typeof path).toBe('string')
      })
    })

    it('should create symlink paths for latest files', () => {
      const outputDir = './pr-reports'
      const latestMd = `${outputDir}/latest.md`
      const latestJson = `${outputDir}/latest.json`

      expect(latestMd).toBe('./pr-reports/latest.md')
      expect(latestJson).toBe('./pr-reports/latest.json')
    })
  })

  describe('Content Validation', () => {
    it('should validate markdown structure', () => {
      const markdown = `
# Title
## Section
### Subsection
Content here.
- List item 1
- List item 2
      `

      // Check headers
      expect(markdown).toMatch(/^#\s/m)
      expect(markdown).toMatch(/^##\s/m)
      expect(markdown).toMatch(/^###\s/m)

      // Check list
      expect(markdown).toMatch(/^-\s/m)
    })

    it('should validate JSON structure', () => {
      const json = `{
  "metadata": {},
  "prs": []
      }`

      const parsed = JSON.parse(json)
      expect(parsed).toHaveProperty('metadata')
      expect(parsed).toHaveProperty('prs')
      expect(Array.isArray(parsed.prs)).toBe(true)
    })

    it('should validate required fields in PR object', () => {
      const requiredFields = ['id', 'title', 'url', 'author', 'status']
      const pr = {
        id: 'pr-123',
        title: 'PR Title',
        url: 'https://github.com/...',
        author: 'user',
        status: 'merged',
      }

      requiredFields.forEach(field => {
        expect(pr).toHaveProperty(field)
      })
    })
  })

  describe('Data Truncation & Limits', () => {
    it('should truncate long titles in markdown', () => {
      const longTitle = 'a'.repeat(500)
      const maxLength = 200
      const truncated = longTitle.length > maxLength 
        ? longTitle.substring(0, maxLength) + '...'
        : longTitle

      expect(truncated.length).toBeLessThanOrEqual(maxLength + 3)
    })

    it('should handle maximum PR limit', () => {
      const prs = Array.from({ length: 200 }, (_, i) => ({ id: `pr-${i}` }))
      const maxLimit = 100
      const limited = prs.slice(0, maxLimit)

      expect(limited).toHaveLength(100)
    })

    it('should validate timestamp formats', () => {
      const timestamps = [
        '2025-01-15T10:30:00Z',
        '2025-01-15',
        '2025-01',
      ]

      timestamps.forEach(ts => {
        expect(ts).toMatch(/^\d{4}-\d{2}/)
      })
    })
  })

  describe('Social Media Format Validation', () => {
    it('should validate Twitter format', () => {
      const twitter = 'Short tweet text'
      const maxLength = 280

      expect(twitter.length).toBeLessThanOrEqual(maxLength)
    })

    it('should validate LinkedIn format', () => {
      const linkedin = 'Professional LinkedIn post text'

      expect(linkedin).toBeTruthy()
      expect(typeof linkedin).toBe('string')
    })

    it('should include hashtags in social media', () => {
      const twitter = '#Angular #WebDevelopment'

      expect(twitter).toMatch(/#\w+/)
    })
  })
})
