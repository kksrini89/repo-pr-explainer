import { initializeDatabase, getPRCount } from '../lib/storage.js'
import { env } from '../config/env.js'

/**
 * Handler for health checks
 * GET /api/health
 */
export async function GET() {
  try {
    console.log('[API] Health check request received')

    // Initialize database and check connection
    await initializeDatabase(env.DATABASE_URL)
    const prCount = await getPRCount()

    console.log('[API] Health check passed. Cached PRs:', prCount)

    return new Response(
      JSON.stringify({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        database: 'connected',
        cachedPRs: prCount,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    console.error('[API] Health check failed:', error)

    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return new Response(
      JSON.stringify({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: errorMessage,
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}
