import { z } from 'zod'
import { analyzePR } from '../mastra/agents/pr-analyzer.js'
import { githubPRFetcherTool } from '../mastra/tools/github-pr-fetcher.js'
import { upsertPR, getPRById } from '../lib/storage.js'
import { PRRecord } from '../storage/schema.js'

/**
 * Input schema for PR analysis workflow
 */
export const prAnalysisInputSchema = z.object({
  since: z.date().optional().describe('Fetch PRs since this date'),
  limit: z.number().int().positive().default(10).describe('Maximum PRs to analyze'),
  format: z.enum(['json', 'markdown']).default('json').describe('Output format'),
})

/**
 * Single analyzed PR output schema
 */
const analyzedPRSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string(),
  author: z.string(),
  status: z.enum(['merged', 'open', 'draft']),
  executiveSummary: z.string(),
  technicalDetails: z.array(z.string()),
  impactStatement: z.string(),
  socialMedia: z.object({
    twitter: z.string(),
    linkedin: z.string(),
  }),
  analyzedAt: z.string(),
})

/**
 * Workflow output schema
 */
export const prAnalysisOutputSchema = z.object({
  prs: z.array(analyzedPRSchema),
  metadata: z.object({
    totalAnalyzed: z.number(),
    cached: z.number(),
    new: z.number(),
    generatedAt: z.string(),
    format: z.enum(['json', 'markdown']),
  }),
})

/**
 * Execute PR Analysis Workflow
 * Orchestrates: fetch PRs → analyze each → store results → format output
 *
 * @param input - Workflow input parameters
 * @returns Analyzed PR data with metadata
 */
export async function executePRAnalysisWorkflow(
  input: z.infer<typeof prAnalysisInputSchema>
): Promise<z.infer<typeof prAnalysisOutputSchema>> {
  try {
    console.log('[Workflow] Starting PR Analysis Workflow')

    // Step 1: Fetch PRs from GitHub
    console.log('[Workflow] Step 1: Fetching PRs from GitHub')
    const fetchResult = (await githubPRFetcherTool.execute(
      {
        filter: 'feat',
        limit: input.limit,
        since: input.since?.toISOString(),
      } as any
    )) as any

    if (!fetchResult.success) {
      throw new Error('Failed to fetch PRs from GitHub')
    }

    console.log(
      `[Workflow] Fetched ${fetchResult.prs.length} PRs (${fetchResult.stats.cached} cached, ${fetchResult.stats.new} new)`
    )

    // Step 2: Analyze PRs in parallel batches
    console.log(`[Workflow] Step 2: Analyzing ${fetchResult.prs.length} PRs`)
    const CONCURRENCY_LIMIT = 3
    const analyses = []

    for (let i = 0; i < fetchResult.prs.length; i += CONCURRENCY_LIMIT) {
      const batch = fetchResult.prs.slice(i, i + CONCURRENCY_LIMIT)

      const batchResults = await Promise.all(
        batch.map(async (pr: any) => {
          try {
            console.log(`[Workflow] Analyzing PR: ${pr.id}`)

            const result = await analyzePR(pr.id, pr.title, pr.description, pr.url, pr.author)

            return {
              id: pr.id,
              title: pr.title,
              url: pr.url,
              author: pr.author,
              status: pr.status,
              executiveSummary: result.executiveSummary,
              technicalDetails: result.technicalDetails,
              impactStatement: result.impactStatement,
              socialMedia: result.socialMedia,
            }
          } catch (error) {
            console.error(`[Workflow] Error analyzing PR ${pr.id}:`, error)
            // Return fallback on error
            return {
              id: pr.id,
              title: pr.title,
              url: pr.url,
              author: pr.author,
              status: pr.status,
              executiveSummary: `Failed to analyze PR: ${error instanceof Error ? error.message : 'Unknown error'}`,
              technicalDetails: ['See PR on GitHub for details'],
              impactStatement: 'Please review the PR description directly',
              socialMedia: {
                twitter: `Check out: ${pr.title}`,
                linkedin: `Interesting PR: ${pr.title}`,
              },
            }
          }
        })
      )

      analyses.push(...batchResults)
    }

    console.log(`[Workflow] Successfully analyzed ${analyses.length} PRs`)

    // Step 3: Store analysis results in database
    console.log(`[Workflow] Step 3: Storing ${analyses.length} analysis results`)
    let storedCount = 0

    for (const analysis of analyses) {
      try {
        const now = new Date().toISOString()

        // Get existing PR to preserve some fields
        const existing = await getPRById(analysis.id)

        const prRecord: PRRecord = {
          id: analysis.id,
          title: analysis.title,
          url: analysis.url,
          author: analysis.author,
          status: analysis.status,
          description: existing?.description || '',
          summary: analysis.executiveSummary,
          created_at: existing?.created_at || now,
          updated_at: now,
          last_analyzed_at: now,
          technical_details: {
            details: analysis.technicalDetails,
            impact: analysis.impactStatement,
          },
          social_media: analysis.socialMedia,
          version: (existing?.version || 0) + 1,
        }

        await upsertPR(prRecord)
        storedCount++
      } catch (error) {
        console.error(`[Workflow] Error storing PR ${analysis.id}:`, error)
      }
    }

    console.log(`[Workflow] Stored ${storedCount} analysis results`)

    // Step 4: Format and return output
    console.log(`[Workflow] Step 4: Formatting output as ${input.format}`)
    const now = new Date().toISOString()

    const output = {
      prs: analyses.map((analysis) => ({
        id: analysis.id,
        title: analysis.title,
        url: analysis.url,
        author: analysis.author,
        status: analysis.status,
        executiveSummary: analysis.executiveSummary,
        technicalDetails: analysis.technicalDetails,
        impactStatement: analysis.impactStatement,
        socialMedia: analysis.socialMedia,
        analyzedAt: now,
      })),
      metadata: {
        totalAnalyzed: fetchResult.stats.total,
        cached: fetchResult.stats.cached,
        new: fetchResult.stats.new,
        generatedAt: now,
        format: input.format,
      },
    }

    console.log('[Workflow] PR Analysis Workflow completed successfully')

    return output
  } catch (error) {
    console.error('[Workflow] Fatal error:', error)
    throw error
  }
}

export type PRAnalysisInput = z.infer<typeof prAnalysisInputSchema>
export type PRAnalysisOutput = z.infer<typeof prAnalysisOutputSchema>
