import { mastra } from '../mastra/index.js'
import { githubPRFetcherTool } from '../mastra/tools/github-pr-fetcher.js'
import { z } from 'zod'

/**
 * Request body schema
 */
const analyzeRequestSchema = z.object({
  filter: z.string().default('feat'),
  limit: z.number().int().positive().default(10),
  since: z.string().optional(),
})

/**
 * Handler for analyzing PRs
 * POST /api/analyze-prs
 */
export async function POST(req: Request) {
  try {
    console.log('[API] Analyze PRs request received')

    // Parse request body
    let body: unknown
    try {
      body = await req.json()
    } catch {
      body = {}
    }

    // Validate input
    const validatedInput = analyzeRequestSchema.parse(body)
    console.log('[API] Validated input:', validatedInput)

    // Execute GitHub PR fetcher tool
    console.log('[API] Executing GitHub PR fetcher...')
    const result = await githubPRFetcherTool.execute({
      context: validatedInput,
      mastra,
      runId: undefined,
      runtimeContext: { registry: new Map() },
      tracingContext: { currentSpan: undefined },
      suspend: undefined,
      resumeData: undefined,
    })

    console.log('[API] Tool execution complete:', result)

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('[API] Error:', error)

    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
        prs: [],
        stats: { total: 0, cached: 0, new: 0 },
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}
