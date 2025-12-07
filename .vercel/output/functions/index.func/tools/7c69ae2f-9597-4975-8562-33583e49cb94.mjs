import { z, e as env, c as createTool } from '../mastra.mjs';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { createClient } from '@libsql/client';
import 'stream/web';
import 'crypto';
import 'fs';
import 'module';
import 'os';
import 'path';
import 'events';

class GitHubFetcher {
  client;
  constructor() {
    this.client = axios.create({
      baseURL: "https://github.com",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
      },
      timeout: 3e4
    });
  }
  /**
   * Fetch PR list HTML from GitHub search
   * @param repo - Repository in format "owner/repo"
   * @param filter - Filter keyword (e.g., "feat")
   * @returns HTML content
   */
  async fetchPRListHTML(repo, filter) {
    try {
      const url = `/${repo}/pulls?q=is%3Apr+is%3Amerged+${encodeURIComponent(filter)}`;
      const response = await this.client.get(url);
      return response.data;
    } catch (error) {
      console.error(`Error fetching PR list for ${repo}:`, error);
      throw new Error(`Failed to fetch PR list: ${error}`);
    }
  }
  /**
   * Parse PR list HTML using cheerio
   * Extracts PR links, titles, authors, and status
   * @param html - HTML content
   * @param filter - Filter keyword for additional filtering
   * @returns Array of parsed PRs
   */
  async parsePRListHTML(html, filter) {
    const $ = cheerio.load(html);
    const prs = [];
    $('a[data-hovercard-type="pull_request"]').each((_, element) => {
      try {
        const link = $(element);
        const href = link.attr("href");
        const title = link.text().trim();
        if (!href || !title) return;
        if (!title.toLowerCase().includes(filter.toLowerCase())) {
          return;
        }
        const prMatch = href.match(/\/pull\/(\d+)/);
        const prNumber = prMatch ? prMatch[1] : null;
        if (!prNumber) return;
        const row = link.closest("li") || link.closest("tr") || link.parent().parent();
        let author = "unknown";
        const authorText = row.find('a[href*="/"]').eq(1)?.text().trim() || "";
        if (authorText.startsWith("@")) {
          author = authorText;
        } else {
          const authorLink = row.find('a[data-hovercard-type="user"]');
          if (authorLink.length > 0) {
            author = "@" + authorLink.text().trim();
          }
        }
        let status = "open";
        const rowText = row.text().toLowerCase();
        if (rowText.includes("merged") || href.includes("merged")) {
          status = "merged";
        } else if (rowText.includes("draft")) {
          status = "draft";
        }
        prs.push({
          id: `pr-${prNumber}`,
          title,
          url: `https://github.com${href}`,
          author,
          status
        });
      } catch (error) {
        console.warn("Error parsing PR row:", error);
      }
    });
    return prs;
  }
  /**
   * Fetch individual PR description
   * @param prUrl - Full PR URL
   * @returns PR description text
   */
  async fetchPRDescription(prUrl) {
    try {
      const path = prUrl.includes("github.com") ? new URL(prUrl).pathname : prUrl;
      const response = await this.client.get(path);
      const $ = cheerio.load(response.data);
      let description = "";
      description = $('div[id^="issue_body_"]').text().trim() || $(".TimelineItem-body .markdown-body").first().text().trim() || $("[data-issue-body-id]").text().trim() || $('[class*="markdown-body"]').first().text().trim() || $('[class*="comment-body"]').first().text().trim() || "";
      if (!description) {
        description = $(".TimelineItem .comment-body").first().text().trim() || "No description provided";
      }
      return description || "No description provided";
    } catch (error) {
      console.error(`Error fetching PR description for ${prUrl}:`, error);
      return "Failed to fetch description";
    }
  }
}
const gitHubFetcher = new GitHubFetcher();
async function fetchPRListHTML(repo, filter) {
  return gitHubFetcher.fetchPRListHTML(repo, filter);
}
async function parsePRListHTML(html, filter) {
  return gitHubFetcher.parsePRListHTML(html, filter);
}
async function fetchPRDescription(prUrl) {
  return gitHubFetcher.fetchPRDescription(prUrl);
}

const CREATE_PR_TABLE = `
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
`;
const CREATE_PR_INDICES = `
  CREATE INDEX IF NOT EXISTS idx_prs_status ON prs(status);
  CREATE INDEX IF NOT EXISTS idx_prs_author ON prs(author);
  CREATE INDEX IF NOT EXISTS idx_prs_created_at ON prs(created_at);
  CREATE INDEX IF NOT EXISTS idx_prs_last_analyzed ON prs(last_analyzed_at);
`;

let dbClient = null;
async function initializeDatabase(databaseUrl) {
  if (dbClient) {
    return dbClient;
  }
  dbClient = createClient({
    url: databaseUrl
  });
  await createTablesIfNotExist();
  return dbClient;
}
async function createTablesIfNotExist() {
  if (!dbClient) {
    throw new Error("Database not initialized. Call initializeDatabase first.");
  }
  try {
    await dbClient.execute(CREATE_PR_TABLE);
    await dbClient.execute(CREATE_PR_INDICES);
  } catch (error) {
    console.error("Error creating database tables:", error);
    throw error;
  }
}
function getDbClient() {
  if (!dbClient) {
    throw new Error("Database not initialized. Call initializeDatabase first.");
  }
  return dbClient;
}
async function upsertPR(pr) {
  const client = getDbClient();
  const result = await client.execute(
    `SELECT id FROM prs WHERE id = ?`,
    [pr.id]
  );
  if (result.rows.length > 0) {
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
        null,
        null,
        pr.id
      ]
    );
  } else {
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
        null,
        null,
        pr.version
      ]
    );
  }
}
async function getPRById(id) {
  const client = getDbClient();
  const result = await client.execute(`SELECT * FROM prs WHERE id = ?`, [id]);
  if (result.rows.length === 0) {
    return null;
  }
  return parseRow(result.rows[0]);
}
function parseRow(row) {
  const r = row;
  return {
    id: r.id,
    title: r.title,
    url: r.url,
    author: r.author,
    status: r.status,
    description: r.description,
    summary: r.summary || null,
    created_at: r.created_at,
    updated_at: r.updated_at,
    last_analyzed_at: r.last_analyzed_at || null,
    technical_details: r.technical_details ? JSON.parse(r.technical_details) : null,
    social_media: r.social_media ? JSON.parse(r.social_media) : null,
    version: Number(r.version) || 1
  };
}

const fetchPRsInputSchema = z.object({
  filter: z.string().default(env.GITHUB_PR_FILTER).describe('PR filter keyword (e.g., "feat")'),
  limit: z.number().int().positive().default(10).describe("Maximum number of PRs to fetch"),
  since: z.string().optional().describe("ISO date to fetch PRs since")
});
const fetchPRsOutputSchema = z.object({
  success: z.boolean(),
  prs: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      url: z.string(),
      author: z.string(),
      status: z.enum(["merged", "open", "draft"]),
      description: z.string(),
      cached: z.boolean()
    })
  ),
  stats: z.object({
    total: z.number(),
    cached: z.number(),
    new: z.number()
  })
});
const githubPRFetcherTool = createTool({
  id: "github-pr-fetcher",
  description: "Fetch Angular PRs from GitHub with caching",
  inputSchema: fetchPRsInputSchema,
  outputSchema: fetchPRsOutputSchema,
  execute: async (input) => {
    console.log("[GitHub Fetcher Tool] Input:", input);
    const validatedInput = fetchPRsInputSchema.parse(input.context || input);
    try {
      console.log("[GitHub Fetcher] Initializing database...");
      await initializeDatabase(env.DATABASE_URL);
      console.log("[GitHub Fetcher] Database initialized");
      console.log(
        `[GitHub Fetcher] Fetching PRs from ${env.GITHUB_REPO} with filter: ${validatedInput.filter}`
      );
      const html = await fetchPRListHTML(env.GITHUB_REPO, validatedInput.filter);
      const parsedPRs = await parsePRListHTML(html, validatedInput.filter);
      console.log(`[GitHub Fetcher] Found ${parsedPRs.length} PRs matching filter`);
      const processedPRs = [];
      let cachedCount = 0;
      let newCount = 0;
      for (const pr of parsedPRs.slice(0, validatedInput.limit)) {
        try {
          const cached = await getPRById(pr.id);
          if (cached) {
            cachedCount++;
            processedPRs.push({
              ...pr,
              description: cached.description,
              cached: true
            });
            console.log(`[GitHub Fetcher] Using cached PR: ${pr.id}`);
          } else {
            console.log(`[GitHub Fetcher] Fetching description for PR: ${pr.id}`);
            const description = await fetchPRDescription(pr.url);
            const now = (/* @__PURE__ */ new Date()).toISOString();
            const prRecord = {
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
              version: 1
            };
            await upsertPR(prRecord);
            newCount++;
            processedPRs.push({
              ...pr,
              description,
              cached: false
            });
            console.log(`[GitHub Fetcher] Stored new PR: ${pr.id}`);
          }
        } catch (error) {
          console.error(`[GitHub Fetcher] Error processing PR ${pr.id}:`, error);
        }
      }
      console.log(
        `[GitHub Fetcher] Complete: ${cachedCount} cached, ${newCount} new PRs`
      );
      return {
        success: true,
        prs: processedPRs,
        stats: {
          total: processedPRs.length,
          cached: cachedCount,
          new: newCount
        }
      };
    } catch (error) {
      console.error("[GitHub Fetcher] Error:", error);
      return {
        success: false,
        prs: [],
        stats: {
          total: 0,
          cached: 0,
          new: 0
        }
      };
    }
  }
});

export { githubPRFetcherTool };
