import { generateText } from 'ai'
import { z } from 'zod'
import { env } from '../../config/env.js'

/**
 * Output schema for PR analysis
 */
export const analyzeOutputSchema = z.object({
  prId: z.string(),
  executiveSummary: z.string().describe('1-paragraph executive summary'),
  technicalDetails: z.array(z.string()).describe('2-3 key technical points'),
  impactStatement: z.string().describe('Impact on developers'),
  socialMedia: z.object({
    twitter: z.string().describe('280-char Twitter post'),
    linkedin: z.string().describe('Professional LinkedIn post'),
  }),
})

/**
 * System prompt for PR analysis
 */
const SYSTEM_PROMPT = `You are an expert Angular framework analyst and technical writer. Your role is to analyze Angular Pull Requests and create compelling summaries for developers and technical writers.

When analyzing a PR, you MUST provide a JSON response with this exact structure:
{
  "executiveSummary": "1-paragraph summary explaining what the PR does and why it matters",
  "technicalDetails": ["point 1", "point 2", "point 3"],
  "impactStatement": "How this change affects developers using Angular",
  "socialMedia": {
    "twitter": "280-character tweet with emojis",
    "linkedin": "5-7 sentence professional post"
  }
}

Guidelines:
- Executive Summary: Concise, target developers with varying experience
- Technical Details: 2-3 specific technical points, APIs, implementation details
- Impact Statement: Consider breaking changes, new capabilities, performance, migration
- Twitter: Under 280 chars, exciting, emoji-friendly, community-focused
- LinkedIn: Professional, warm, 5-7 sentences, suitable for technical leaders

Return ONLY valid JSON, no additional text.`

/**
 * Analyze a PR and generate summary, technical details, and social media content
 * Uses OpenRouter API with specified model
 *
 * @param prId - PR identifier
 * @param title - PR title
 * @param description - PR description/body
 * @param url - PR URL
 * @param author - PR author
 * @returns Analyzed PR data with summaries and social media content
 */
export async function analyzePR(
  prId: string,
  title: string,
  description: string,
  url: string,
  author: string
): Promise<z.infer<typeof analyzeOutputSchema>> {
  try {
    console.log(`[PR Analyzer] Analyzing PR: ${prId}`)

    const prompt = `Analyze this Angular PR and return only JSON:

**Title**: ${title}
**Author**: ${author}
**URL**: ${url}

**Description**:
${description}

Respond with ONLY this JSON structure (no markdown, no extra text):
{
  "executiveSummary": "...",
  "technicalDetails": ["...", "...", "..."],
  "impactStatement": "...",
  "socialMedia": {
    "twitter": "...",
    "linkedin": "..."
  }
}`

    const { text } = await generateText({
      model: {
        apiKey: env.OPENROUTER_API_KEY,
        baseURL: env.OPENROUTER_BASE_URL,
        defaultObjectGenerationMode: 'tool',
      } as any,
      system: SYSTEM_PROMPT,
      prompt,
      temperature: 0.7,
      maxTokens: 1000,
    })

    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error(`Failed to extract JSON from LLM response: ${text}`)
    }

    const analysis = JSON.parse(jsonMatch[0])

    // Validate output format
    const result = analyzeOutputSchema.parse({
      prId,
      ...analysis,
    })

    console.log(`[PR Analyzer] Successfully analyzed PR: ${prId}`)
    return result
  } catch (error) {
    console.error(`[PR Analyzer] Error analyzing PR ${prId}:`, error)
    throw error
  }
}

export type PRAnalysisResult = z.infer<typeof analyzeOutputSchema>
