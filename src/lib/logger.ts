/**
 * Simple logger wrapper for consistent logging across the application
 * Provides info, warn, error, and debug methods with timestamps and context
 */

type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'

interface LogEntry {
  timestamp: string
  level: LogLevel
  context?: string
  message: string
  data?: unknown
}

/**
 * Get current timestamp in ISO format
 */
function getTimestamp(): string {
  return new Date().toISOString()
}

/**
 * Format log message with timestamp and context
 */
function formatLog(entry: LogEntry): string {
  let msg = `[${entry.timestamp}] [${entry.level}]`
  if (entry.context) {
    msg += ` [${entry.context}]`
  }
  msg += ` ${entry.message}`

  if (entry.data !== undefined) {
    msg += ` | ${JSON.stringify(entry.data)}`
  }

  return msg
}

/**
 * Logger instance with context
 */
class Logger {
  private context: string

  constructor(context: string = 'App') {
    this.context = context
  }

  /**
   * Create a child logger with additional context
   */
  child(additionalContext: string): Logger {
    return new Logger(`${this.context}:${additionalContext}`)
  }

  /**
   * Log info message
   */
  info(message: string, data?: unknown): void {
    const entry: LogEntry = {
      timestamp: getTimestamp(),
      level: 'INFO',
      context: this.context,
      message,
      data,
    }
    console.log(formatLog(entry))
  }

  /**
   * Log warning message
   */
  warn(message: string, data?: unknown): void {
    const entry: LogEntry = {
      timestamp: getTimestamp(),
      level: 'WARN',
      context: this.context,
      message,
      data,
    }
    console.warn(formatLog(entry))
  }

  /**
   * Log error message
   */
  error(message: string, error?: unknown, data?: unknown): void {
    const errorData: Record<string, unknown> = {}
    if (error instanceof Error) {
      errorData.error = error.message
      errorData.stack = error.stack
    }
    if (data && typeof data === 'object') {
      Object.assign(errorData, data)
    }

    const entry: LogEntry = {
      timestamp: getTimestamp(),
      level: 'ERROR',
      context: this.context,
      message,
      data: Object.keys(errorData).length > 0 ? errorData : undefined,
    }
    console.error(formatLog(entry))
  }

  /**
   * Log debug message (only in development)
   */
  debug(message: string, data?: unknown): void {
    if (process.env.NODE_ENV === 'development') {
      const entry: LogEntry = {
        timestamp: getTimestamp(),
        level: 'DEBUG',
        context: this.context,
        message,
        data,
      }
      console.debug(formatLog(entry))
    }
  }
}

/**
 * Create a logger instance with optional context
 * @param context - Context identifier for logs (e.g., 'GitHub', 'Mastra', 'Workflow')
 * @returns Logger instance
 *
 * @example
 * const logger = createLogger('GitHub')
 * logger.info('Fetching PRs...')
 * logger.error('Failed to fetch', error)
 */
export function createLogger(context?: string): Logger {
  return new Logger(context)
}

/**
 * Global logger instance (default context)
 */
export const logger = createLogger('App')
