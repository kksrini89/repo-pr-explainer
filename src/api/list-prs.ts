import { getAllPRs, getPRCount } from '../lib/storage.js'
import { initializeDatabase } from '../lib/storage.js'
import { env } from '../config/env.js'

/**
 * Handler for listing cached PRs
 * GET /api/list-prs
 */
export async function GET(req: Request) {
  try {
    console.log('[API] List cached PRs request received')

    // Initialize database
    await initializeDatabase(env.DATABASE_URL)

    // Get all cached PRs
    const prs = await getAllPRs(50)
    const total = await getPRCount()

    console.log(`[API] Retrieved ${prs.length} PRs from cache`)

    return new Response(
      JSON.stringify({
        success: true,
        prs: prs.map(pr => ({
          id: pr.id,
          title: pr.title,
          url: pr.url,
          author: pr.author,
          status: pr.status,
          description: pr.description,
          cached: true,
        })),
        stats: {
          total: prs.length,
          cached: total,
          new: 0,
        },
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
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
