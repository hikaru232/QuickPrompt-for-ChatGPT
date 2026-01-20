/**
 * QuickPrompt Internationalization (i18n) Module
 * Handles language detection and message retrieval
 */

/**
 * Get a localized message from Chrome's i18n API
 * @param {string} key - Message key from messages.json
 * @param {Array} substitutions - Optional placeholders
 * @returns {string} Localized message or key if not found
 */
export function getMessage(key, substitutions = []) {
  try {
    const message = chrome.i18n.getMessage(key, substitutions);
    return message || key;
  } catch (_e) {
    return key;
  }
}

/**
 * Get the current UI language
 * @returns {string} Language code (e.g., 'en', 'ja')
 */
export function getUILanguage() {
  return chrome.i18n.getUILanguage();
}

/**
 * Check if the current language is Japanese
 * @returns {boolean}
 */
export function isJapanese() {
  const lang = getUILanguage();
  return lang.startsWith('ja');
}

/**
 * Apply localization to all elements with data-i18n attribute
 * @param {Element} root - Root element to search within (default: document)
 */
export function localizeDocument(root = document) {
  const elements = root.querySelectorAll('[data-i18n]');

  elements.forEach(element => {
    const key = element.getAttribute('data-i18n');
    const message = getMessage(key);

    if (element.hasAttribute('data-i18n-attr')) {
      // Set as attribute (e.g., placeholder, title)
      const attr = element.getAttribute('data-i18n-attr');
      element.setAttribute(attr, message);
    } else {
      // Set as text content
      element.textContent = message;
    }
  });
}

/**
 * Format a date according to locale
 * @param {number} timestamp - Unix timestamp
 * @param {Object} options - Intl.DateTimeFormat options
 * @returns {string} Formatted date string
 */
export function formatDate(timestamp, options = {}) {
  if (!timestamp) { return '-'; }

  const defaultOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  };

  const lang = getUILanguage();
  return new Intl.DateTimeFormat(lang, { ...defaultOptions, ...options })
    .format(new Date(timestamp));
}

/**
 * Format a relative time (e.g., "2 hours ago")
 * @param {number} timestamp - Unix timestamp
 * @returns {string} Relative time string
 */
export function formatRelativeTime(timestamp) {
  if (!timestamp) { return '-'; }

  const now = Date.now();
  const diff = now - timestamp;

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  const lang = getUILanguage();
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });

  if (days > 0) {
    return rtf.format(-days, 'day');
  } else if (hours > 0) {
    return rtf.format(-hours, 'hour');
  } else if (minutes > 0) {
    return rtf.format(-minutes, 'minute');
  } else {
    return rtf.format(-seconds, 'second');
  }
}
