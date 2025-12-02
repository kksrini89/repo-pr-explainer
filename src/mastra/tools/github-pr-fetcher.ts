import { createTool } from '@mastra/core'
import { z } from 'zod'
import { env } from '../../config/env.js'
import {
  fetchPRListHTML,
  parsePRListHTML,
  fetchPRDescription,
} from '../../lib/github.js'
import {
  initializeDatabase,
  getPRById,
  getPRsByDateRange,
  upsertPR,
  getAllPRs,
} from '../../lib/storage.js'
import { PRRecord } from '../../storage/schema.js'

/**
 * Input schema for GitHub PR fetcher tool
 */
const fetchPRsInputSchema = z.object({
  filter: z.string().default(env.GITHUB_PR_FILTER).describe('PR filter keyword (e.g., "feat")'),
  limit: z.number().int().positive().default(10).describe('Maximum number of PRs to fetch'),
  since: z.string().optional().describe('ISO date to fetch PRs since'),
})

/**
 * Output schema for GitHub PR fetcher tool
 */
const fetchPRsOutputSchema = z.object({
  success: z.boolean(),
  prs: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      url: z.string(),
      author: z.string(),
      status: z.enum(['merged', 'open', 'draft']),
      description: z.string(),
      cached: z.boolean(),
    })
  ),
  stats: z.object({
    total: z.number(),
    cached: z.number(),
    new: z.number(),
  }),
})

/**
 * GitHub PR Fetcher Tool
 * Fetches PRs from GitHub, checks cache, and stores new ones
 */
export const githubPRFetcherTool = createTool({
  id: 'github-pr-fetcher',
  description: 'Fetch Angular PRs from GitHub with caching',
  inputSchema: fetchPRsInputSchema,
  outputSchema: fetchPRsOutputSchema,
  execute: async (input) => {
    console.log('[GitHub Fetcher Tool] Input:', input)
    const validatedInput = fetchPRsInputSchema.parse(input.context || input)
    try {
      // Initialize database before use
      console.log('[GitHub Fetcher] Initializing database...')
      await initializeDatabase(env.DATABASE_URL)
      console.log('[GitHub Fetcher] Database initialized')

      console.log(
        `[GitHub Fetcher] Fetching PRs from ${env.GITHUB_REPO} with filter: ${validatedInput.filter}`
      )

      // Step 1: Fetch PR list from GitHub
      const html = await fetchPRListHTML(env.GITHUB_REPO, validatedInput.filter)
      const parsedPRs = await parsePRListHTML(html, validatedInput.filter)

      console.log(`[GitHub Fetcher] Found ${parsedPRs.length} PRs matching filter`)

      // Step 2: Process each PR
      const processedPRs: Array<{
        id: string
        title: string
        url: string
        author: string
        status: 'merged' | 'open' | 'draft'
        description: string
        cached: boolean
      }> = []

      let cachedCount = 0
      let newCount = 0

      for (const pr of parsedPRs.slice(0, validatedInput.limit)) {
        try {
          // Check cache
          const cached = await getPRById(pr.id)

          if (cached) {
            // Use cached description
            cachedCount++
            processedPRs.push({
              ...pr,
              description: cached.description,
              cached: true,
            })
            console.log(`[GitHub Fetcher] Using cached PR: ${pr.id}`)
          } else {
            // Fetch description from GitHub
            console.log(`[GitHub Fetcher] Fetching description for PR: ${pr.id}`)
            const description = await fetchPRDescription(pr.url)

            // Store in database
            const now = new Date().toISOString()
            const prRecord: PRRecord = {
              id: pr.id,
              title: pr.title,
              url: pr.url,
              author: pr.author,
              status: pr.status,
              description,
              summary: null,
              created_at: now,
              updated_at: now,
              last_analyzed_at: null,
              technical_details: null,
              social_media: null,
              version: 1,
            }

            await upsertPR(prRecord)
            newCount++

            processedPRs.push({
              ...pr,
              description,
              cached: false,
            })
            console.log(`[GitHub Fetcher] Stored new PR: ${pr.id}`)
          }
        } catch (error) {
          console.error(`[GitHub Fetcher] Error processing PR ${pr.id}:`, error)
        }
      }

      console.log(
        `[GitHub Fetcher] Complete: ${cachedCount} cached, ${newCount} new PRs`
      )

      return {
        success: true,
        prs: processedPRs,
        stats: {
          total: processedPRs.length,
          cached: cachedCount,
          new: newCount,
        },
      }
    } catch (error) {
      console.error('[GitHub Fetcher] Error:', error)
      return {
        success: false,
        prs: [],
        stats: {
          total: 0,
          cached: 0,
          new: 0,
        },
      }
    }
  },
})
