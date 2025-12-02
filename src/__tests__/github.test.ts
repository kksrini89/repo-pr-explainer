import { describe, it, expect, vi } from 'vitest'
import * as cheerio from 'cheerio'

/**
 * GitHub Fetcher and Parser Tests
 * Tests PR fetching and HTML parsing logic
 */

describe('GitHub PR Fetcher', () => {
  describe('HTML Parsing', () => {
    it('should parse PR list HTML correctly', () => {
      const mockHTML = `
        <div data-testid="pr-row">
          <a data-testid="pr-title-link" href="/angular/angular/pull/54321">feat: implement new feature</a>
          <a data-testid="pr-author-link">john-doe</a>
          <div data-testid="pr-merged-icon"></div>
        </div>
        <div data-testid="pr-row">
          <a data-testid="pr-title-link" href="/angular/angular/pull/54320">fix: resolve bug</a>
          <a data-testid="pr-author-link">jane-smith</a>
        </div>
      `

      const $ = cheerio.load(mockHTML)
      const prs: any[] = []

      $('[data-testid="pr-row"]').each((_, element) => {
        const row = $(element)
        const titleLink = row.find('[data-testid="pr-title-link"]')
        const title = titleLink.text().trim()
        const href = titleLink.attr('href')

        if (href && title) {
          const authorLink = row.find('[data-testid="pr-author-link"]')
          const author = authorLink.text().trim()

          let status: 'merged' | 'open' | 'draft' = 'open'
          if (row.find('[data-testid="pr-merged-icon"]').length > 0) {
            status = 'merged'
          } else if (row.find('[data-testid="pr-draft-icon"]').length > 0) {
            status = 'draft'
          }

          const prMatch = href.match(/\/pull\/(\d+)/)
          const prNumber = prMatch ? prMatch[1] : null

          if (prNumber) {
            prs.push({
              id: `pr-${prNumber}`,
              title,
              url: `https://github.com${href}`,
              author: author || 'unknown',
              status,
            })
          }
        }
      })

      expect(prs).toHaveLength(2)
      expect(prs[0]).toEqual({
        id: 'pr-54321',
        title: 'feat: implement new feature',
        url: 'https://github.com/angular/angular/pull/54321',
        author: 'john-doe',
        status: 'merged',
      })
      expect(prs[1]).toEqual({
        id: 'pr-54320',
        title: 'fix: resolve bug',
        url: 'https://github.com/angular/angular/pull/54320',
        author: 'jane-smith',
        status: 'open',
      })
    })

    it('should identify merged PRs correctly', () => {
      const mockHTML = `
        <div data-testid="pr-row">
          <a data-testid="pr-title-link" href="/angular/angular/pull/100">merged pr</a>
          <a data-testid="pr-author-link">user</a>
          <div data-testid="pr-merged-icon"></div>
        </div>
      `

      const $ = cheerio.load(mockHTML)
      const row = $('[data-testid="pr-row"]')
      
      const status = row.find('[data-testid="pr-merged-icon"]').length > 0 ? 'merged' : 'open'
      expect(status).toBe('merged')
    })

    it('should identify draft PRs correctly', () => {
      const mockHTML = `
        <div data-testid="pr-row">
          <a data-testid="pr-title-link" href="/angular/angular/pull/100">draft pr</a>
          <a data-testid="pr-author-link">user</a>
          <div data-testid="pr-draft-icon"></div>
        </div>
      `

      const $ = cheerio.load(mockHTML)
      const row = $('[data-testid="pr-row"]')
      
      const status = row.find('[data-testid="pr-draft-icon"]').length > 0 
        ? 'draft' 
        : row.find('[data-testid="pr-merged-icon"]').length > 0 
        ? 'merged' 
        : 'open'
      expect(status).toBe('draft')
    })

    it('should handle missing PR author gracefully', () => {
      const mockHTML = `
        <div data-testid="pr-row">
          <a data-testid="pr-title-link" href="/angular/angular/pull/100">some pr</a>
        </div>
      `

      const $ = cheerio.load(mockHTML)
      const row = $('[data-testid="pr-row"]')
      const authorLink = row.find('[data-testid="pr-author-link"]')
      const author = authorLink.text().trim() || 'unknown'
      
      expect(author).toBe('unknown')
    })

    it('should extract PR number from URL correctly', () => {
      const href = '/angular/angular/pull/54321'
      const prMatch = href.match(/\/pull\/(\d+)/)
      const prNumber = prMatch ? prMatch[1] : null

      expect(prNumber).toBe('54321')
    })
  })

  describe('PR Filtering', () => {
    it('should filter PRs by keyword in title', () => {
      const mockHTML = `
        <div data-testid="pr-row">
          <a data-testid="pr-title-link" href="/angular/angular/pull/1">feat: new feature</a>
          <a data-testid="pr-author-link">user</a>
        </div>
        <div data-testid="pr-row">
          <a data-testid="pr-title-link" href="/angular/angular/pull/2">fix: bug fix</a>
          <a data-testid="pr-author-link">user</a>
        </div>
        <div data-testid="pr-row">
          <a data-testid="pr-title-link" href="/angular/angular/pull/3">feat: another feature</a>
          <a data-testid="pr-author-link">user</a>
        </div>
      `

      const filter = 'feat'
      const $ = cheerio.load(mockHTML)
      const filteredPrs: any[] = []

      $('[data-testid="pr-row"]').each((_, element) => {
        const row = $(element)
        const titleLink = row.find('[data-testid="pr-title-link"]')
        const title = titleLink.text().trim()

        if (title.toLowerCase().includes(filter.toLowerCase())) {
          const href = titleLink.attr('href')
          const prMatch = href?.match(/\/pull\/(\d+)/)
          const prNumber = prMatch ? prMatch[1] : null

          if (prNumber) {
            filteredPrs.push({
              id: `pr-${prNumber}`,
              title,
            })
          }
        }
      })

      expect(filteredPrs).toHaveLength(2)
      expect(filteredPrs.every(pr => pr.title.includes('feat'))).toBe(true)
    })

    it('should be case-insensitive when filtering', () => {
      const title = 'FEAT: uppercase feature'
      const filter = 'feat'

      const matches = title.toLowerCase().includes(filter.toLowerCase())
      expect(matches).toBe(true)
    })

    it('should handle empty results', () => {
      const mockHTML = `
        <div data-testid="pr-row">
          <a data-testid="pr-title-link" href="/angular/angular/pull/1">fix: bug fix</a>
          <a data-testid="pr-author-link">user</a>
        </div>
      `

      const filter = 'feat'
      const $ = cheerio.load(mockHTML)
      const filteredPrs: any[] = []

      $('[data-testid="pr-row"]').each((_, element) => {
        const row = $(element)
        const titleLink = row.find('[data-testid="pr-title-link"]')
        const title = titleLink.text().trim()

        if (title.toLowerCase().includes(filter.toLowerCase())) {
          const href = titleLink.attr('href')
          const prMatch = href?.match(/\/pull\/(\d+)/)
          const prNumber = prMatch ? prMatch[1] : null

          if (prNumber) {
            filteredPrs.push({ id: `pr-${prNumber}`, title })
          }
        }
      })

      expect(filteredPrs).toHaveLength(0)
    })
  })

  describe('URL Construction', () => {
    it('should build correct GitHub PR search URL', () => {
      const repo = 'angular/angular'
      const filter = 'feat'
      const url = `/${repo}/pulls?q=is%3Apr+is%3Amerged+${encodeURIComponent(filter)}`

      expect(url).toBe('/angular/angular/pulls?q=is%3Apr+is%3Amerged+feat')
    })

    it('should construct PR URLs correctly', () => {
      const href = '/angular/angular/pull/54321'
      const fullUrl = `https://github.com${href}`

      expect(fullUrl).toBe('https://github.com/angular/angular/pull/54321')
    })
  })

  describe('Error Handling', () => {
    it('should handle malformed HTML gracefully', () => {
      const malformedHTML = '<div>incomplete html'
      
      expect(() => {
        cheerio.load(malformedHTML)
      }).not.toThrow()
    })

    it('should skip rows with missing required fields', () => {
      const mockHTML = `
        <div data-testid="pr-row">
          <!-- Missing href -->
          <a data-testid="pr-title-link">no href</a>
        </div>
        <div data-testid="pr-row">
          <a data-testid="pr-title-link" href="/angular/angular/pull/100">valid pr</a>
        </div>
      `

      const $ = cheerio.load(mockHTML)
      const validPrs: any[] = []

      $('[data-testid="pr-row"]').each((_, element) => {
        const row = $(element)
        const titleLink = row.find('[data-testid="pr-title-link"]')
        const title = titleLink.text().trim()
        const href = titleLink.attr('href')

        if (href && title) {
          const prMatch = href.match(/\/pull\/(\d+)/)
          const prNumber = prMatch ? prMatch[1] : null

          if (prNumber) {
            validPrs.push({ id: `pr-${prNumber}`, title })
          }
        }
      })

      expect(validPrs).toHaveLength(1)
      expect(validPrs[0].id).toBe('pr-100')
    })
  })

  describe('PR Description Extraction', () => {
    it('should extract PR description from HTML', () => {
      const mockHTML = `
        <div data-testid="pr-description-content">
          This is the PR description with important details.
        </div>
      `

      const $ = cheerio.load(mockHTML)
      const description = $('[data-testid="pr-description-content"]').text().trim()

      expect(description).toBe('This is the PR description with important details.')
    })

    it('should handle missing description content', () => {
      const mockHTML = '<div></div>'

      const $ = cheerio.load(mockHTML)
      const description = 
        $('[data-testid="pr-description-content"]').text().trim() ||
        'No description provided'

      expect(description).toBe('No description provided')
    })

    it('should fallback to comment body if description not found', () => {
      const mockHTML = `
        <div class="comment-body">
          Fallback description from comment.
        </div>
      `

      const $ = cheerio.load(mockHTML)
      const description =
        $('[data-testid="pr-description-content"]').text().trim() ||
        $('[class*="comment-body"]').first().text().trim() ||
        'No description provided'

      expect(description).toBe('Fallback description from comment.')
    })
  })
})
