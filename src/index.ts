#!/usr/bin/env node

/**
 * Angular PR Explainer - CLI Entry Point
 * Main command-line interface for analyzing Angular PRs
 */

import {
  parseArgs,
  analyzeCommand,
  listCachedCommand,
  clearCacheCommand,
  validateEnvCommand,
  showHelp,
} from './cli/commands.ts'

/**
 * Main CLI runner
 * Routes commands and handles errors
 */
async function main(): Promise<void> {
  try {
    // Parse command-line arguments
    const { command, options } = parseArgs(process.argv)

    // Route to appropriate command
    switch (command) {
      case 'analyze':
        await analyzeCommand(options)
        break

      case 'list-cached':
        await listCachedCommand(options)
        break

      case 'clear-cache':
        await clearCacheCommand()
        break

      case 'validate-env':
        await validateEnvCommand()
        break

      case 'help':
      case '--help':
      case '-h':
        showHelp()
        break

      case '--version':
      case '-v':
        console.log('angular-pr-explainer v1.0.0')
        break

      default:
        console.error(`❌ Unknown command: ${command}`)
        console.log(`\nRun 'yarn analyze help' for available commands.`)
        process.exit(1)
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`\n❌ Fatal Error: ${message}`)
    process.exit(1)
  }
}

// Run CLI
main()
