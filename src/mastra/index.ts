import { Mastra } from '@mastra/core'
import { LibSQLStore } from '@mastra/libsql'
import { VercelDeployer } from '@mastra/deployer-vercel'
import { createClient } from '@libsql/client'
import { env } from '../config/env.js'
import { githubPRFetcherTool } from './tools/github-pr-fetcher.js'

const dbClient = createClient({
  url: env.DATABASE_URL,
  authToken: env.TURSO_AUTH_TOKEN,
})

/**
 * Mastra instance with LibSQL storage and Vercel deployer
 * Configured for serverless deployment on Vercel
 */
export const mastra = new Mastra({
  storage: new LibSQLStore({
    client: dbClient,
  }),
  deployer: new VercelDeployer({
    maxDuration: 300,    // 5 minutes for PR analysis
    memory: 1024,        // 1 GB
    regions: ['sfo1', 'iad1'],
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
