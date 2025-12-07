import { Mastra } from '@mastra/core'
import { LibSQLStore } from '@mastra/libsql'
import { createClient } from '@libsql/client'
import { env } from '../config/env.js'
import { githubPRFetcherTool } from './tools/github-pr-fetcher.js'

const dbClient = createClient({
  url: env.DATABASE_URL,
  authToken: env.TURSO_AUTH_TOKEN,
})

/**
 * Mastra instance with LibSQL storage and tools
 * Configured for serverless deployment on Vercel
 * Uses vercel.json for deployment configuration
 */
export const mastra = new Mastra({
  storage: new LibSQLStore({
    client: dbClient,
  }),
  bundler: {
    externals: ['axios', 'cheerio'],
  },
})

/**
 * Initialize Mastra instance
 */
export function initializeMastra() {
  return mastra
}

/**
 * Get Mastra instance
 */
export function getMastra(): typeof mastra {
  return mastra
}
