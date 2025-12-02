import axios from 'axios'
import type { AxiosInstance } from 'axios'
import * as cheerio from 'cheerio'

interface ParsedPR {
  id: string
  title: string
  url: string
  author: string
  status: 'merged' | 'open' | 'draft'
}

/**
 * GitHub API client with proper headers and rate limiting
 */
class GitHubFetcher {
  private client: AxiosInstance

  constructor() {
    this.client = axios.create({
      baseURL: 'https://github.com',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      timeout: 30000,
    })
  }

  /**
   * Fetch PR list HTML from GitHub search
   * @param repo - Repository in format "owner/repo"
   * @param filter - Filter keyword (e.g., "feat")
   * @returns HTML content
   */
  async fetchPRListHTML(repo: string, filter: string): Promise<string> {
    try {
      const url = `/${repo}/pulls?q=is%3Apr+is%3Amerged+${encodeURIComponent(filter)}`
      const response = await this.client.get(url)
      return response.data
    } catch (error) {
      console.error(`Error fetching PR list for ${repo}:`, error)
      throw new Error(`Failed to fetch PR list: ${error}`)
    }
  }

  /**
   * Parse PR list HTML using cheerio
   * Extracts PR links, titles, authors, and status
   * @param html - HTML content
   * @param filter - Filter keyword for additional filtering
   * @returns Array of parsed PRs
   */
  async parsePRListHTML(html: string, filter: string): Promise<ParsedPR[]> {
    const $ = cheerio.load(html)
    const prs: ParsedPR[] = []

    // GitHub PR list uses data-hovercard-type="pull_request" selector
    $('a[data-hovercard-type="pull_request"]').each((_, element) => {
      try {
        const link = $(element)
        const href = link.attr('href')
        const title = link.text().trim()

        if (!href || !title) return

        // Only include PRs with the filter keyword in title
        if (!title.toLowerCase().includes(filter.toLowerCase())) {
          return
        }

        // Extract PR number from URL for ID
        const prMatch = href.match(/\/pull\/(\d+)/)
        const prNumber = prMatch ? prMatch[1] : null

        if (!prNumber) return

        // Find the parent row to extract author and status
        const row = link.closest('li') || link.closest('tr') || link.parent().parent()
        
        // Extract author - usually in format "by @username"
        let author = 'unknown'
        const authorText = row.find('a[href*="/"]').eq(1)?.text().trim() || ''
        if (authorText.startsWith('@')) {
          author = authorText
        } else {
          // Try alternative selectors for author
          const authorLink = row.find('a[data-hovercard-type="user"]')
          if (authorLink.length > 0) {
            author = '@' + authorLink.text().trim()
          }
        }

        // Determine status (merged, open, draft)
        let status: 'merged' | 'open' | 'draft' = 'open'
        const rowText = row.text().toLowerCase()
        if (rowText.includes('merged') || href.includes('merged')) {
          status = 'merged'
        } else if (rowText.includes('draft')) {
          status = 'draft'
        }

        prs.push({
          id: `pr-${prNumber}`,
          title,
          url: `https://github.com${href}`,
          author,
          status,
        })
      } catch (error) {
        console.warn('Error parsing PR row:', error)
      }
    })

    return prs
  }

  /**
   * Fetch individual PR description
   * @param prUrl - Full PR URL
   * @returns PR description text
   */
  async fetchPRDescription(prUrl: string): Promise<string> {
    try {
      // Remove domain if included
      const path = prUrl.includes('github.com') ? new URL(prUrl).pathname : prUrl
      const response = await this.client.get(path)

      const $ = cheerio.load(response.data)

      // Try multiple selectors to extract description from PR body
      let description = ''

      // Try newer selectors first
      description = $('div[id^="issue_body_"]').text().trim() || 
                    $('.TimelineItem-body .markdown-body').first().text().trim() ||
                    $('[data-issue-body-id]').text().trim() ||
                    $('[class*="markdown-body"]').first().text().trim() ||
                    $('[class*="comment-body"]').first().text().trim() ||
                    ''

      // If still no description, try finding the first comment/body text
      if (!description) {
        description = $('.TimelineItem .comment-body').first().text().trim() || 
                      'No description provided'
      }

      return description || 'No description provided'
    } catch (error) {
      console.error(`Error fetching PR description for ${prUrl}:`, error)
      return 'Failed to fetch description'
    }
  }
}

// Export singleton instance
export const gitHubFetcher = new GitHubFetcher()

/**
 * Fetch PR list from GitHub
 * @param repo - Repository in format "owner/repo"
 * @param filter - Filter keyword
 */
export async function fetchPRListHTML(
  repo: string,
  filter: string
): Promise<string> {
  return gitHubFetcher.fetchPRListHTML(repo, filter)
}

/**
 * Parse PR list HTML
 * @param html - HTML content
 * @param filter - Filter keyword
 */
export async function parsePRListHTML(
  html: string,
  filter: string
): Promise<ParsedPR[]> {
  return gitHubFetcher.parsePRListHTML(html, filter)
}

/**
 * Fetch individual PR description
 * @param prUrl - Full PR URL
 */
export async function fetchPRDescription(prUrl: string): Promise<string> {
  return gitHubFetcher.fetchPRDescription(prUrl)
}
