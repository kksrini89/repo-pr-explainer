import { createClient, Client } from '@libsql/client'
import { CREATE_PR_TABLE, CREATE_PR_INDICES, PRRecord } from '../storage/schema.js'

let dbClient: Client | null = null

/**
 * Initialize database connection with LibSQL
 * @param databaseUrl - Database URL (file:// or http://)
 * @returns LibSQL client instance
 */
export async function initializeDatabase(databaseUrl: string): Promise<Client> {
  if (dbClient) {
    return dbClient
  }

  dbClient = createClient({
    url: databaseUrl,
  })

  await createTablesIfNotExist()
  return dbClient
}

/**
 * Create tables and indices if they don't exist
 */
export async function createTablesIfNotExist(): Promise<void> {
  if (!dbClient) {
    throw new Error('Database not initialized. Call initializeDatabase first.')
  }

  try {
    await dbClient.execute(CREATE_PR_TABLE)
    await dbClient.execute(CREATE_PR_INDICES)
  } catch (error) {
    console.error('Error creating database tables:', error)
    throw error
  }
}

/**
 * Get database client instance
 */
export function getDbClient(): Client {
  if (!dbClient) {
    throw new Error('Database not initialized. Call initializeDatabase first.')
  }
  return dbClient
}

/**
 * Create or update a PR record
 * @param pr - PR data to store
 */
export async function upsertPR(pr: PRRecord): Promise<void> {
  const client = getDbClient()

  const result = await client.execute(
    `SELECT id FROM prs WHERE id = ?`,
    [pr.id]
  )

  if (result.rows.length > 0) {
    // Update existing
    await client.execute(
      `UPDATE prs SET 
        title = ?, 
        author = ?, 
        status = ?, 
        description = ?, 
        summary = ?, 
        updated_at = ?, 
        last_analyzed_at = ?, 
        technical_details = ?, 
        social_media = ?,
        version = version + 1
       WHERE id = ?`,
      [
        pr.title,
        pr.author,
        pr.status,
        pr.description,
        pr.summary,
        pr.updated_at,
        pr.last_analyzed_at,
        pr.technical_details ? JSON.stringify(pr.technical_details) : null,
        pr.social_media ? JSON.stringify(pr.social_media) : null,
        pr.id,
      ]
    )
  } else {
    // Insert new
    await client.execute(
      `INSERT INTO prs (
        id, title, url, author, status, description, summary,
        created_at, updated_at, last_analyzed_at, 
        technical_details, social_media, version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        pr.id,
        pr.title,
        pr.url,
        pr.author,
        pr.status,
        pr.description,
        pr.summary,
        pr.created_at,
        pr.updated_at,
        pr.last_analyzed_at,
        pr.technical_details ? JSON.stringify(pr.technical_details) : null,
        pr.social_media ? JSON.stringify(pr.social_media) : null,
        pr.version,
      ]
    )
  }
}

/**
 * Get PR by ID
 * @param id - PR ID
 */
export async function getPRById(id: string): Promise<PRRecord | null> {
  const client = getDbClient()
  const result = await client.execute(`SELECT * FROM prs WHERE id = ?`, [id])

  if (result.rows.length === 0) {
    return null
  }

  return parseRow(result.rows[0])
}

/**
 * Get PRs by date range
 * @param since - ISO date string
 * @param until - ISO date string
 */
export async function getPRsByDateRange(
  since: string,
  until?: string
): Promise<PRRecord[]> {
  const client = getDbClient()

  let query = `SELECT * FROM prs WHERE created_at >= ?`
  const params: (string | number)[] = [since]

  if (until) {
    query += ` AND created_at <= ?`
    params.push(until)
  }

  query += ` ORDER BY created_at DESC`

  const result = await client.execute(query, params)
  return result.rows.map(parseRow)
}

/**
 * Search PRs by status
 * @param status - PR status (merged, open, draft)
 * @param limit - Result limit
 */
export async function getPRsByStatus(
  status: 'merged' | 'open' | 'draft',
  limit: number = 50
): Promise<PRRecord[]> {
  const client = getDbClient()
  const result = await client.execute(
    `SELECT * FROM prs WHERE status = ? ORDER BY created_at DESC LIMIT ?`,
    [status, limit]
  )
  return result.rows.map(parseRow)
}

/**
 * Get PRs that haven't been analyzed yet
 */
export async function getUnanalyzedPRs(limit: number = 50): Promise<PRRecord[]> {
  const client = getDbClient()
  const result = await client.execute(
    `SELECT * FROM prs WHERE last_analyzed_at IS NULL ORDER BY created_at ASC LIMIT ?`,
    [limit]
  )
  return result.rows.map(parseRow)
}

/**
 * Get all cached PRs
 */
export async function getAllPRs(limit: number = 100): Promise<PRRecord[]> {
  const client = getDbClient()
  const result = await client.execute(
    `SELECT * FROM prs ORDER BY created_at DESC LIMIT ?`,
    [limit]
  )
  return result.rows.map(parseRow)
}

/**
 * Delete all PRs (cache clearing)
 */
export async function clearAllPRs(): Promise<void> {
  const client = getDbClient()
  await client.execute(`DELETE FROM prs`)
}

/**
 * Get PR count
 */
export async function getPRCount(): Promise<number> {
  const client = getDbClient()
  const result = await client.execute(`SELECT COUNT(*) as count FROM prs`)
  return Number(result.rows[0]?.count) || 0
}

/**
 * Parse database row to PRRecord
 */
function parseRow(row: unknown): PRRecord {
  const r = row as Record<string, unknown>
  return {
    id: r.id as string,
    title: r.title as string,
    url: r.url as string,
    author: r.author as string,
    status: r.status as 'merged' | 'open' | 'draft',
    description: r.description as string,
    summary: (r.summary as string) || null,
    created_at: r.created_at as string,
    updated_at: r.updated_at as string,
    last_analyzed_at: (r.last_analyzed_at as string) || null,
    technical_details: r.technical_details ? JSON.parse(r.technical_details as string) : null,
    social_media: r.social_media ? JSON.parse(r.social_media as string) : null,
    version: Number(r.version) || 1,
  }
}
