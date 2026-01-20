/**
 * QuickPrompt Error Handler
 * Handles error logging, DOM change detection, and user notifications
 */

// DOM Selectors for ChatGPT (same as content.js)
const DOM_SELECTORS = {
  textArea: [
    '#prompt-textarea',
    'textarea[data-id="root"]',
    'textarea[placeholder*="Send a message"]',
    'div[contenteditable="true"]'
  ],
  sendButton: [
    'button[data-testid="send-button"]',
    'button[aria-label*="Send"]',
    'form button[type="submit"]'
  ]
};

const MAX_ERROR_LOGS = 100;

/**
 * Find element using fallback selectors
 * @param {Array<string>} selectorList - Array of CSS selectors
 * @returns {Element|null} Found element or null
 */
function findElement(selectorList) {
  for (const selector of selectorList) {
    const element = document.querySelector(selector);
    if (element) { return element; }
  }
  return null;
}

export const ErrorHandler = {
  /**
     * Detect if ChatGPT DOM structure has changed
     * @returns {boolean} True if critical elements found, false otherwise
     */
  detectDOMChanges() {
    const textArea = findElement(DOM_SELECTORS.textArea);
    if (!textArea) {
      this.reportError('DOM_STRUCTURE_CHANGED', {
        message: 'ChatGPT input field not found',
        timestamp: Date.now(),
        url: window.location.href
      });
      return false;
    }
    return true;
  },

  /**
     * Report and log an error locally (no external transmission)
     * @param {string} type - Error type identifier
     * @param {Object} details - Error details object
     */
  async reportError(type, details) {
    try {
      const { errorLogs = [] } = await chrome.storage.local.get('errorLogs');

      errorLogs.push({
        type,
        details,
        timestamp: Date.now(),
        userAgent: navigator.userAgent
      });

      // Keep only the latest MAX_ERROR_LOGS entries
      if (errorLogs.length > MAX_ERROR_LOGS) {
        errorLogs.splice(0, errorLogs.length - MAX_ERROR_LOGS);
      }

      await chrome.storage.local.set({ errorLogs });

      // Also log to console for debugging
      // eslint-disable-next-line no-console
      console.warn(`[QuickPrompt Error] ${type}:`, details);
    } catch (_e) {
      // Silent fail if storage is unavailable
    }
  },

  /**
     * Get all stored error logs
     * @returns {Promise<Array>} Array of error log entries
     */
  async getErrorLogs() {
    try {
      const { errorLogs = [] } = await chrome.storage.local.get('errorLogs');
      return errorLogs;
    } catch (_e) {
      return [];
    }
  },

  /**
     * Clear all error logs
     */
  async clearErrorLogs() {
    try {
      await chrome.storage.local.remove('errorLogs');
    } catch (_e) {
      // Silent fail
    }
  },

  /**
     * Show a non-intrusive toast notification to the user
     * @param {string} message - Message to display
     * @param {string} type - 'error', 'warning', or 'info'
     */
  showUserError(message, type = 'error') {
    // Check if we're in a context where we can create DOM elements
    if (typeof document === 'undefined') {
      return;
    }

    // Remove existing toast if present
    const existingToast = document.querySelector('.quickprompt-toast');
    if (existingToast) {
      existingToast.remove();
    }

    // Create toast element
    const toast = document.createElement('div');
    toast.className = `quickprompt-toast quickprompt-toast-${type}`;

    // Determine icon based on type
    const icons = {
      error: '❌',
      warning: '⚠️',
      info: 'ℹ️',
      success: '✅'
    };

    toast.innerHTML = `
      <span class="quickprompt-toast-icon">${icons[type] || icons.info}</span>
      <span class="quickprompt-toast-message">${this.escapeHtml(message)}</span>
    `;

    // Apply styles inline to avoid CSS conflicts
    Object.assign(toast.style, {
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      zIndex: '999999',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '12px 16px',
      background: type === 'error' ? '#ef4444' :
        type === 'warning' ? '#f59e0b' :
          type === 'success' ? '#10b981' : '#6366f1',
      color: 'white',
      borderRadius: '8px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      fontSize: '14px',
      fontWeight: '500',
      animation: 'quickprompt-toast-slide 0.3s ease',
      transition: 'opacity 0.3s ease, transform 0.3s ease'
    });

    // Add animation keyframes if not already added
    if (!document.getElementById('quickprompt-toast-styles')) {
      const styleSheet = document.createElement('style');
      styleSheet.id = 'quickprompt-toast-styles';
      styleSheet.textContent = `
        @keyframes quickprompt-toast-slide {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `;
      document.head.appendChild(styleSheet);
    }

    document.body.appendChild(toast);

    // Auto-remove after 3 seconds
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  },

  /**
     * Escape HTML to prevent XSS
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
     */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  /**
     * Wrap a function with error handling
     * @param {Function} fn - Function to wrap
     * @param {string} context - Context description for error logging
     * @returns {Function} Wrapped function
     */
  wrapWithErrorHandling(fn, context) {
    return async (...args) => {
      try {
        return await fn(...args);
      } catch (error) {
        this.reportError('RUNTIME_ERROR', {
          context,
          message: error.message,
          stack: error.stack
        });
        throw error;
      }
    };
  }
};
