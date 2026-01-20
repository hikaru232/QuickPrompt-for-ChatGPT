/**
 * QuickPrompt Storage Manager
 * Handles all Chrome storage operations for prompts and settings
 */

const STORAGE_KEYS = {
  PROMPTS: 'prompts',
  SETTINGS: 'settings',
  STATS: 'stats'
};

const DEFAULT_SETTINGS = {
  language: 'auto',
  theme: 'system',
  panelPosition: 'right',
  panelAutoHide: false,
  sortBy: 'usage'
};

export const StorageManager = {
  /**
   * Get all prompts from local storage
   * @returns {Promise<Array>} Array of prompt objects
   */
  async getPrompts() {
    const { prompts = [] } = await chrome.storage.local.get(STORAGE_KEYS.PROMPTS);
    return prompts;
  },

  /**
   * Save a prompt (create or update)
   * @param {Object} prompt - Prompt object to save
   * @returns {Promise<Array>} Updated prompts array
   */
  async savePrompt(prompt) {
    const prompts = await this.getPrompts();
    const index = prompts.findIndex(p => p.id === prompt.id);

    if (index >= 0) {
      // Update existing prompt
      prompts[index] = {
        ...prompts[index],
        ...prompt,
        updatedAt: Date.now()
      };
    } else {
      // Create new prompt
      prompts.push({
        id: crypto.randomUUID(),
        title: prompt.title || '',
        content: prompt.content || '',
        shortcut: prompt.shortcut || '',
        usageCount: 0,
        lastUsedAt: null,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        ...prompt
      });
    }

    await chrome.storage.local.set({ [STORAGE_KEYS.PROMPTS]: prompts });
    return prompts;
  },

  /**
   * Delete a prompt by ID
   * @param {string} promptId - ID of prompt to delete
   * @returns {Promise<Array>} Updated prompts array
   */
  async deletePrompt(promptId) {
    const prompts = await this.getPrompts();
    const filtered = prompts.filter(p => p.id !== promptId);
    await chrome.storage.local.set({ [STORAGE_KEYS.PROMPTS]: filtered });
    return filtered;
  },

  /**
   * Increment usage count for a prompt
   * @param {string} promptId - ID of prompt to update
   */
  async incrementUsage(promptId) {
    const prompts = await this.getPrompts();
    const prompt = prompts.find(p => p.id === promptId);
    if (prompt) {
      prompt.usageCount++;
      prompt.lastUsedAt = Date.now();
      await chrome.storage.local.set({ [STORAGE_KEYS.PROMPTS]: prompts });
    }
  },

  /**
   * Get user settings from sync storage
   * @returns {Promise<Object>} Settings object
   */
  async getSettings() {
    const { settings = {} } = await chrome.storage.sync.get(STORAGE_KEYS.SETTINGS);
    return { ...DEFAULT_SETTINGS, ...settings };
  },

  /**
   * Save user settings to sync storage
   * @param {Object} newSettings - Partial settings to update
   * @returns {Promise<Object>} Updated settings object
   */
  async saveSettings(newSettings) {
    const settings = await this.getSettings();
    const updated = { ...settings, ...newSettings };
    await chrome.storage.sync.set({ [STORAGE_KEYS.SETTINGS]: updated });
    return updated;
  },

  /**
   * Get usage statistics
   * @returns {Promise<Object>} Stats object
   */
  async getStats() {
    const { stats = { totalInsertions: 0 } } = await chrome.storage.local.get(STORAGE_KEYS.STATS);
    return stats;
  },

  /**
   * Increment total insertions counter
   */
  async incrementTotalInsertions() {
    const stats = await this.getStats();
    stats.totalInsertions++;
    await chrome.storage.local.set({ [STORAGE_KEYS.STATS]: stats });
  }
};


