import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { formatMarkdownReport } from './markdown.js'
import { PRAnalysisOutput } from '../workflows/pr-analysis-workflow.js'

/**
 * Format analysis results as JSON
 * Creates structured output for programmatic consumption
 *
 * @param data - PR analysis output
 * @returns JSON string
 */
export function formatToJSON(data: PRAnalysisOutput): string {
  return JSON.stringify(data, null, 2)
}

/**
 * Format analysis results as Markdown
 * Wrapper around markdown formatting functions
 *
 * @param data - PR analysis output
 * @returns Markdown string
 */
export function formatToMarkdown(data: PRAnalysisOutput): string {
  return formatMarkdownReport(data)
}

/**
 * Save formatted output to disk
 * Creates timestamped files and a "latest" version for easy access
 *
 * @param format - Output format (json or markdown)
 * @param content - Formatted content to save
 * @param outputDir - Directory to save files to
 * @returns Object containing file paths created
 *
 * @example
 * const result = await saveFormattedOutput('json', jsonContent, './pr-reports')
 * // Returns: { timestamped: './pr-reports/angular-prs-2025-01-15.json', latest: './pr-reports/latest.json' }
 */
export async function saveFormattedOutput(
  format: 'json' | 'markdown',
  content: string,
  outputDir: string
): Promise<{
  timestamped: string
  latest: string
}> {
  try {
    // Create output directory if it doesn't exist
    await mkdir(outputDir, { recursive: true })
    console.log(`[Formatter] Output directory ready: ${outputDir}`)

    // Generate timestamps
    const now = new Date()
    const dateStr = now.toISOString().split('T')[0] // YYYY-MM-DD
    const ext = format === 'json' ? 'json' : 'md'

    // File paths
    const timestampedPath = join(outputDir, `angular-prs-${dateStr}.${ext}`)
    const latestPath = join(outputDir, `latest.${ext}`)

    // Write timestamped file
    await writeFile(timestampedPath, content, 'utf-8')
    console.log(`[Formatter] Saved timestamped file: ${timestampedPath}`)

    // Write latest file (overwrites previous)
    await writeFile(latestPath, content, 'utf-8')
    console.log(`[Formatter] Saved latest file: ${latestPath}`)

    return {
      timestamped: timestampedPath,
      latest: latestPath,
    }
  } catch (error) {
    console.error('[Formatter] Error saving formatted output:', error)
    throw error
  }
}

/**
 * Format and save analysis results in multiple formats
 * Convenience function to save both JSON and Markdown
 *
 * @param data - PR analysis output
 * @param outputDir - Directory to save files
 * @param formats - Which formats to save ('json', 'markdown', or both)
 * @returns Object with paths to created files
 *
 * @example
 * const files = await formatAndSave(analysisOutput, './pr-reports', ['json', 'markdown'])
 * // Returns: { json: { timestamped, latest }, markdown: { timestamped, latest } }
 */
export async function formatAndSave(
  data: PRAnalysisOutput,
  outputDir: string,
  formats: ('json' | 'markdown')[] = ['json', 'markdown']
): Promise<{
  json?: { timestamped: string; latest: string }
  markdown?: { timestamped: string; latest: string }
}> {
  const results: any = {}

  try {
    if (formats.includes('json')) {
      const jsonContent = formatToJSON(data)
      results.json = await saveFormattedOutput('json', jsonContent, outputDir)
    }

    if (formats.includes('markdown')) {
      const markdownContent = formatToMarkdown(data)
      results.markdown = await saveFormattedOutput('markdown', markdownContent, outputDir)
    }

    console.log('[Formatter] Successfully saved all formats')
    return results
  } catch (error) {
    console.error('[Formatter] Error in formatAndSave:', error)
    throw error
  }
}

/**
 * Generate a summary report for social media distribution
 * Creates a compact version with only Twitter and LinkedIn posts
 *
 * @param data - PR analysis output
 * @returns String with social media content ready to share
 */
export function generateSocialMediaReport(data: PRAnalysisOutput): string {
  let report = `# Angular PR Social Media Report\n\n`
  report += `Generated: ${new Date(data.metadata.generatedAt).toLocaleString('en-US')}\n\n`

  for (let i = 0; i < data.prs.length; i++) {
    const pr = data.prs[i]
    const number = i + 1

    report += `## PR #${number}: ${pr.title}\n\n`
    report += `**Link:** ${pr.url}\n\n`

    report += `### 🐦 Twitter\n`
    report += '```\n'
    report += pr.socialMedia.twitter + '\n'
    report += '```\n\n'

    report += `### 💼 LinkedIn\n`
    report += '```\n'
    report += pr.socialMedia.linkedin + '\n'
    report += '```\n\n'
  }

  report += `---\n\n_Report generated: ${new Date(data.metadata.generatedAt).toISOString()}_\n`

  return report
}
