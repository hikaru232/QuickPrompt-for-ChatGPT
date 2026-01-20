/**
 * QuickPrompt Prompts Manager
 * Handles prompt sorting, filtering, and manipulation
 */

/**
 * Sort prompts based on specified criteria
 * @param {Array} prompts - Array of prompts
 * @param {string} sortBy - Sort criteria: 'usage', 'recent', 'alphabetical'
 * @returns {Array} Sorted prompts
 */
export function sortPrompts(prompts, sortBy = 'usage') {
  const sorted = [...prompts];

  switch (sortBy) {
    case 'usage':
      return sorted.sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0));
    case 'recent':
      return sorted.sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0));
    case 'alphabetical':
      return sorted.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    default:
      return sorted;
  }
}

/**
 * Filter prompts by search query
 * @param {Array} prompts - Array of prompts
 * @param {string} query - Search query
 * @returns {Array} Filtered prompts
 */
export function filterPrompts(prompts, query) {
  if (!query || !query.trim()) {
    return prompts;
  }

  const lowerQuery = query.toLowerCase().trim();
  return prompts.filter(prompt =>
    (prompt.title || '').toLowerCase().includes(lowerQuery) ||
        (prompt.content || '').toLowerCase().includes(lowerQuery) ||
        (prompt.shortcut || '').toLowerCase().includes(lowerQuery)
  );
}

/**
 * Generate a unique ID for a new prompt
 * @returns {string} UUID
 */
export function generatePromptId() {
  return crypto.randomUUID();
}

/**
 * Validate prompt data
 * @param {Object} prompt - Prompt object to validate
 * @returns {Object} Validation result with isValid and errors
 */
export function validatePrompt(prompt) {
  const errors = [];

  if (!prompt.title || prompt.title.trim().length === 0) {
    errors.push('Title is required');
  }

  if (prompt.title && prompt.title.length > 50) {
    errors.push('Title must be 50 characters or less');
  }

  if (!prompt.content || prompt.content.trim().length === 0) {
    errors.push('Content is required');
  }

  if (prompt.shortcut && prompt.shortcut.length > 10) {
    errors.push('Shortcut must be 10 characters or less');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Create a new prompt object with default values
 * @param {Object} data - Prompt data
 * @returns {Object} Complete prompt object
 */
export function createPrompt(data) {
  return {
    id: generatePromptId(),
    title: data.title || '',
    content: data.content || '',
    shortcut: data.shortcut || '',
    usageCount: 0,
    lastUsedAt: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...data
  };
}

/**
 * Update an existing prompt
 * @param {Object} existing - Existing prompt object
 * @param {Object} updates - Fields to update
 * @returns {Object} Updated prompt object
 */
export function updatePrompt(existing, updates) {
  return {
    ...existing,
    ...updates,
    updatedAt: Date.now()
  };
}
