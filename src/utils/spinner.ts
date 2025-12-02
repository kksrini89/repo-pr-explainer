/**
 * Simple CLI spinner utility for async operations
 * Provides visual feedback during long-running tasks
 */

const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏']

let currentFrame = 0
let spinnerInterval: NodeJS.Timeout | null = null
let isActive = false

/**
 * Start a spinner with the given message
 */
export function start(message: string): void {
  if (isActive) return

  isActive = true
  currentFrame = 0

  spinnerInterval = setInterval(() => {
    process.stdout.write(
      `\r${frames[currentFrame % frames.length]} ${message}`
    )
    currentFrame++
  }, 80)
}

/**
 * Stop the spinner
 */
export function stop(): void {
  if (spinnerInterval) {
    clearInterval(spinnerInterval)
    spinnerInterval = null
    process.stdout.write('\r')
    isActive = false
  }
}

/**
 * Stop spinner and show success message
 */
export function succeed(message: string): void {
  stop()
  console.log(`✅ ${message}`)
}

/**
 * Stop spinner and show error message
 */
export function fail(message: string): void {
  stop()
  console.log(`❌ ${message}`)
}

/**
 * Stop spinner and show info message
 */
export function info(message: string): void {
  stop()
  console.log(`ℹ️  ${message}`)
}

/**
 * Stop spinner and show warning message
 */
export function warn(message: string): void {
  stop()
  console.log(`⚠️  ${message}`)
}
