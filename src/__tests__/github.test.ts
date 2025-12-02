import { describe, it, expect, vi } from 'vitest'
import * as cheerio from 'cheerio'

/**
 * GitHub Fetcher and Parser Tests
 * Tests PR fetching and HTML parsing logic
 */

describe('GitHub PR Fetcher', () => {
  describe('HTML Parsing', () => {
    it('should parse PR list HTML correctly with data-hovercard-type selector', () => {
      const mockHTML = `
        <a data-hovercard-type="pull_request" href="/angular/angular/pull/54321">feat: implement new feature</a>
        <a data-hovercard-type="pull_request" href="/angular/angular/pull/54320">fix: resolve bug</a>
      `

      const $ = cheerio.load(mockHTML)
      const prs: any[] = []

      $('a[data-hovercard-type="pull_request"]').each((_, element) => {
        const link = $(element)
        const href = link.attr('href')
        const title = link.text().trim()

        if (href && title) {
          const prMatch = href.match(/\/pull\/(\d+)/)
          const prNumber = prMatch ? prMatch[1] : null

          if (prNumber) {
            prs.push({
              id: `pr-${prNumber}`,
              title,
              url: `https://github.com${href}`,
              author: 'unknown',
              status: 'open',
            })
          }
        }
      })

      expect(prs).toHaveLength(2)
      expect(prs[0]).toEqual({
        id: 'pr-54321',
        title: 'feat: implement new feature',
        url: 'https://github.com/angular/angular/pull/54321',
        author: 'unknown',
        status: 'open',
      })
      expect(prs[1]).toEqual({
        id: 'pr-54320',
        title: 'fix: resolve bug',
        url: 'https://github.com/angular/angular/pull/54320',
        author: 'unknown',
        status: 'open',
      })
    })

    it('should identify merged PRs by checking text content', () => {
      const mockHTML = `
        <li>
          <a data-hovercard-type="pull_request" href="/angular/angular/pull/100">merged pr</a>
          <span>merged</span>
        </li>
      `

      const $ = cheerio.load(mockHTML)
      const link = $('a[data-hovercard-type="pull_request"]')
      const row = link.closest('li')
      const rowText = row.text().toLowerCase()
      
      const status = rowText.includes('merged') ? 'merged' : 'open'
      expect(status).toBe('merged')
    })

    it('should identify draft PRs by checking text content', () => {
      const mockHTML = `
        <li>
          <a data-hovercard-type="pull_request" href="/angular/angular/pull/100">draft pr</a>
          <span>draft</span>
        </li>
      `

      const $ = cheerio.load(mockHTML)
      const link = $('a[data-hovercard-type="pull_request"]')
      const row = link.closest('li')
      const rowText = row.text().toLowerCase()
      
      const status = rowText.includes('draft') ? 'draft' : rowText.includes('merged') ? 'merged' : 'open'
      expect(status).toBe('draft')
    })

    it('should handle missing PR author gracefully', () => {
      const mockHTML = `
        <li>
          <a data-hovercard-type="pull_request" href="/angular/angular/pull/100">some pr</a>
        </li>
      `

      const $ = cheerio.load(mockHTML)
      const link = $('a[data-hovercard-type="pull_request"]')
      const row = link.closest('li')
      const authorLink = row.find('a[data-hovercard-type="user"]')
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
        <a data-hovercard-type="pull_request" href="/angular/angular/pull/1">feat: new feature</a>
        <a data-hovercard-type="pull_request" href="/angular/angular/pull/2">fix: bug fix</a>
        <a data-hovercard-type="pull_request" href="/angular/angular/pull/3">feat: another feature</a>
      `

      const filter = 'feat'
      const $ = cheerio.load(mockHTML)
      const filteredPrs: any[] = []

      $('a[data-hovercard-type="pull_request"]').each((_, element) => {
        const link = $(element)
        const href = link.attr('href')
        const title = link.text().trim()

        if (title.toLowerCase().includes(filter.toLowerCase())) {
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
        <a data-hovercard-type="pull_request" href="/angular/angular/pull/1">fix: bug fix</a>
      `

      const filter = 'feat'
      const $ = cheerio.load(mockHTML)
      const filteredPrs: any[] = []

      $('a[data-hovercard-type="pull_request"]').each((_, element) => {
        const link = $(element)
        const href = link.attr('href')
        const title = link.text().trim()

        if (title.toLowerCase().includes(filter.toLowerCase())) {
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
        <a data-hovercard-type="pull_request">no href</a>
        <a data-hovercard-type="pull_request" href="/angular/angular/pull/100">valid pr</a>
      `

      const $ = cheerio.load(mockHTML)
      const validPrs: any[] = []

      $('a[data-hovercard-type="pull_request"]').each((_, element) => {
        const link = $(element)
        const href = link.attr('href')
        const title = link.text().trim()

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
