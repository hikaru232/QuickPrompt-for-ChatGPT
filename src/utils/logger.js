/**
 * QuickPrompt Logger Utility
 * Production-ready logging with environment-aware output
 *
 * In production: errors only
 * In development: all logs (when DEBUG flag is set)
 */

// Check if we're in development mode
// Set this to true during development, false for production
const IS_DEBUG = false;

/**
 * Logger provides consistent, production-safe logging
 */
export const Logger = {
  /**
     * Log debug information (development only)
     * @param {...any} args - Arguments to log
     */
  debug(...args) {
    if (IS_DEBUG) {
      // eslint-disable-next-line no-console
      console.log('[QuickPrompt]', ...args);
    }
  },

  /**
     * Log informational messages (development only)
     * @param {...any} args - Arguments to log
     */
  info(...args) {
    if (IS_DEBUG) {
      // eslint-disable-next-line no-console
      console.info('[QuickPrompt]', ...args);
    }
  },

  /**
     * Log warnings (always shown)
     * @param {...any} args - Arguments to log
     */
  warn(...args) {
    // eslint-disable-next-line no-console
    console.warn('[QuickPrompt]', ...args);
  },

  /**
     * Log errors (always shown)
     * @param {...any} args - Arguments to log
     */
  error(...args) {
    // eslint-disable-next-line no-console
    console.error('[QuickPrompt]', ...args);
  }
};

export default Logger;
