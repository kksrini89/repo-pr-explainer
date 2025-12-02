import { describe, it, expect, beforeEach } from 'vitest'
import { z } from 'zod'

/**
 * Environment Validation Tests
 * Tests Zod schema validation with various conditions
 */

// Replicate the schema for testing
const testEnvSchema = z.object({
  OPENROUTER_API_KEY: z.string().min(1, 'OPENROUTER_API_KEY is required'),
  OPENROUTER_BASE_URL: z.string().url().default('https://openrouter.ai/api/v1'),
  OPENROUTER_MODEL: z.enum([
    'openrouter/openai/gpt-4-turbo',
    'openrouter/google/gemini-pro',
    'openrouter/anthropic/claude-3-sonnet'
  ]).default('openrouter/google/gemini-pro'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required').default('file:./mastra-pr-cache.db'),
  GITHUB_REPO: z.string().default('angular/angular'),
  GITHUB_PR_FILTER: z.string().default('feat'),
  OUTPUT_DIR: z.string().default('./pr-reports'),
  ENABLE_MARKDOWN_OUTPUT: z.string().default('true').transform(v => v === 'true'),
  ENABLE_JSON_OUTPUT: z.string().default('true').transform(v => v === 'true'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
})

describe('Environment Validation', () => {
  describe('Valid Configurations', () => {
    it('should parse valid environment with all required vars', () => {
      const env = {
        OPENROUTER_API_KEY: 'sk-or-v1-test-key',
        DATABASE_URL: 'file:./test.db',
      }
      
      const result = testEnvSchema.parse(env)
      
      expect(result.OPENROUTER_API_KEY).toBe('sk-or-v1-test-key')
      expect(result.DATABASE_URL).toBe('file:./test.db')
    })

    it('should assign default values when not provided', () => {
      const env = {
        OPENROUTER_API_KEY: 'sk-or-v1-test-key',
      }
      
      const result = testEnvSchema.parse(env)
      
      expect(result.OPENROUTER_BASE_URL).toBe('https://openrouter.ai/api/v1')
      expect(result.OPENROUTER_MODEL).toBe('openrouter/google/gemini-pro')
      expect(result.DATABASE_URL).toBe('file:./mastra-pr-cache.db')
      expect(result.GITHUB_REPO).toBe('angular/angular')
      expect(result.GITHUB_PR_FILTER).toBe('feat')
      expect(result.OUTPUT_DIR).toBe('./pr-reports')
      expect(result.NODE_ENV).toBe('development')
    })

    it('should validate all supported OpenRouter models', () => {
      const models = [
        'openrouter/openai/gpt-4-turbo',
        'openrouter/google/gemini-pro',
        'openrouter/anthropic/claude-3-sonnet'
      ]

      models.forEach(model => {
        const env = {
          OPENROUTER_API_KEY: 'sk-or-v1-test-key',
          OPENROUTER_MODEL: model,
        }
        
        const result = testEnvSchema.parse(env)
        expect(result.OPENROUTER_MODEL).toBe(model)
      })
    })

    it('should validate all NODE_ENV values', () => {
      const nodeEnvs = ['development', 'production', 'test']

      nodeEnvs.forEach(env => {
        const config = {
          OPENROUTER_API_KEY: 'sk-or-v1-test-key',
          NODE_ENV: env,
        }
        
        const result = testEnvSchema.parse(config)
        expect(result.NODE_ENV).toBe(env)
      })
    })

    it('should parse boolean string transformations correctly', () => {
      const env = {
        OPENROUTER_API_KEY: 'sk-or-v1-test-key',
        ENABLE_MARKDOWN_OUTPUT: 'true',
        ENABLE_JSON_OUTPUT: 'false',
      }
      
      const result = testEnvSchema.parse(env)
      
      expect(result.ENABLE_MARKDOWN_OUTPUT).toBe(true)
      expect(result.ENABLE_JSON_OUTPUT).toBe(false)
    })
  })

  describe('Invalid Configurations', () => {
    it('should fail with missing OPENROUTER_API_KEY', () => {
      const env = {
        DATABASE_URL: 'file:./test.db',
      }
      
      expect(() => testEnvSchema.parse(env)).toThrow()
    })

    it('should fail with empty OPENROUTER_API_KEY', () => {
      const env = {
        OPENROUTER_API_KEY: '',
        DATABASE_URL: 'file:./test.db',
      }
      
      expect(() => testEnvSchema.parse(env)).toThrow()
    })

    it('should fail with invalid OpenRouter model', () => {
      const env = {
        OPENROUTER_API_KEY: 'sk-or-v1-test-key',
        OPENROUTER_MODEL: 'invalid/model',
      }
      
      expect(() => testEnvSchema.parse(env)).toThrow()
    })

    it('should fail with invalid NODE_ENV', () => {
      const env = {
        OPENROUTER_API_KEY: 'sk-or-v1-test-key',
        NODE_ENV: 'staging',
      }
      
      expect(() => testEnvSchema.parse(env)).toThrow()
    })

    it('should fail with invalid URL format for OPENROUTER_BASE_URL', () => {
      const env = {
        OPENROUTER_API_KEY: 'sk-or-v1-test-key',
        OPENROUTER_BASE_URL: 'not-a-valid-url',
      }
      
      expect(() => testEnvSchema.parse(env)).toThrow()
    })
  })

  describe('Default Value Assignment', () => {
    it('should apply all defaults when only required vars provided', () => {
      const env = {
        OPENROUTER_API_KEY: 'sk-or-v1-test-key',
      }
      
      const result = testEnvSchema.parse(env)
      
      expect(result).toMatchObject({
        OPENROUTER_API_KEY: 'sk-or-v1-test-key',
        OPENROUTER_BASE_URL: 'https://openrouter.ai/api/v1',
        OPENROUTER_MODEL: 'openrouter/google/gemini-pro',
        DATABASE_URL: 'file:./mastra-pr-cache.db',
        GITHUB_REPO: 'angular/angular',
        GITHUB_PR_FILTER: 'feat',
        OUTPUT_DIR: './pr-reports',
        ENABLE_MARKDOWN_OUTPUT: true,
        ENABLE_JSON_OUTPUT: true,
        NODE_ENV: 'development',
      })
    })

    it('should override defaults with provided values', () => {
      const env = {
        OPENROUTER_API_KEY: 'sk-or-v1-test-key',
        OPENROUTER_MODEL: 'openrouter/anthropic/claude-3-sonnet',
        GITHUB_REPO: 'other/repo',
        OUTPUT_DIR: './custom-reports',
      }
      
      const result = testEnvSchema.parse(env)
      
      expect(result.OPENROUTER_MODEL).toBe('openrouter/anthropic/claude-3-sonnet')
      expect(result.GITHUB_REPO).toBe('other/repo')
      expect(result.OUTPUT_DIR).toBe('./custom-reports')
      // Defaults should still apply to unprovided vars
      expect(result.DATABASE_URL).toBe('file:./mastra-pr-cache.db')
    })
  })

  describe('Type Inference', () => {
    it('should correctly type the parsed result', () => {
      const env = {
        OPENROUTER_API_KEY: 'sk-or-v1-test-key',
      }
      
      const result = testEnvSchema.parse(env)
      
      // These assertions verify type correctness
      expect(typeof result.OPENROUTER_API_KEY).toBe('string')
      expect(typeof result.OPENROUTER_BASE_URL).toBe('string')
      expect(typeof result.ENABLE_MARKDOWN_OUTPUT).toBe('boolean')
      expect(typeof result.ENABLE_JSON_OUTPUT).toBe('boolean')
    })
  })
})
