import { z } from 'zod'

const envSchema = z.object({
  // OpenRouter API Configuration
  OPENROUTER_API_KEY: z.string().min(1, 'OPENROUTER_API_KEY is required'),
  OPENROUTER_BASE_URL: z.string().url().default('https://openrouter.ai/api/v1'),
  OPENROUTER_MODEL: z.enum([
    'openrouter/openai/gpt-4-turbo',
    'openrouter/google/gemini-pro',
    'openrouter/anthropic/claude-3-sonnet',
    'openrouter/deepseek/deepseek-v3.2-speciale',
  ]).default('openrouter/google/gemini-pro'),

  // Mastra Storage (Turso)
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  TURSO_AUTH_TOKEN: z.string().min(1, 'TURSO_AUTH_TOKEN is required'),

  // GitHub Configuration
  GITHUB_REPO: z.string().default('angular/angular'),
  GITHUB_PR_FILTER: z.string().default('feat'),

  // Output Configuration
  OUTPUT_DIR: z.string().default('./pr-reports'),
  ENABLE_MARKDOWN_OUTPUT: z.string().default('true').transform(v => v === 'true'),
  ENABLE_JSON_OUTPUT: z.string().default('true').transform(v => v === 'true'),

  // Node environment
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
})

export type EnvConfig = z.infer<typeof envSchema>

/**
 * Validated environment configuration
 * Throws on startup if required variables are missing or invalid
 */
export const env = envSchema.parse(process.env)
