/**
 * Database schema for PR cache using LibSQL
 */

export interface PRRecord {
  id: string
  title: string
  url: string
  author: string
  status: 'merged' | 'open' | 'draft'
  description: string
  summary: string | null
  created_at: string
  updated_at: string
  last_analyzed_at: string | null
  technical_details: Record<string, unknown> | null
  social_media: Record<string, unknown> | null
  version: number
}

/**
 * SQL for creating PR cache table
 */
export const CREATE_PR_TABLE = `
  CREATE TABLE IF NOT EXISTS prs (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    url TEXT NOT NULL UNIQUE,
    author TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('merged', 'open', 'draft')),
    description TEXT NOT NULL,
    summary TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    last_analyzed_at TEXT,
    technical_details JSON,
    social_media JSON,
    version INTEGER NOT NULL DEFAULT 1
  )
`

/**
 * Create indices for common queries
 */
export const CREATE_PR_INDICES = `
  CREATE INDEX IF NOT EXISTS idx_prs_status ON prs(status);
  CREATE INDEX IF NOT EXISTS idx_prs_author ON prs(author);
  CREATE INDEX IF NOT EXISTS idx_prs_created_at ON prs(created_at);
  CREATE INDEX IF NOT EXISTS idx_prs_last_analyzed ON prs(last_analyzed_at);
`
