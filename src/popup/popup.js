/**
 * QuickPrompt Popup Script
 * Main JavaScript for the extension popup
 */

import { StorageManager } from '../utils/storage.js';
import { sortPrompts, filterPrompts } from '../utils/prompts.js';
import { getMessage, localizeDocument } from '../utils/i18n.js';
import { Logger } from '../utils/logger.js';

// State
let prompts = [];
let settings = {};
let selectedIndex = -1;
let editingPromptId = null;

// DOM Elements
const elements = {
  searchInput: null,
  promptList: null,
  emptyState: null,
  addBtn: null,
  settingsBtn: null,
  editModal: null,
  modalTitle: null,
  modalClose: null,
  promptForm: null,
  promptTitle: null,
  promptContent: null,
  promptShortcut: null,
  cancelBtn: null,
  settingsPanel: null,
  settingsClose: null,
  settingLanguage: null,
  settingTheme: null,
  settingSort: null
};

/**
 * Initialize the popup
 */
async function init() {
  // Cache DOM elements
  cacheElements();

  // Load data
  await loadData();

  // Apply theme
  applyTheme(settings.theme);

  // Localize UI
  localizeDocument();

  // Render prompts
  renderPrompts();

  // Setup event listeners
  setupEventListeners();

  // Check for pending prompt content from Alt+I shortcut
  await checkPendingPromptContent();

  // Focus search input (only if modal is not open)
  if (elements.editModal.classList.contains('hidden')) {
    elements.searchInput.focus();
  }
}

/**
 * Check for pending prompt content from Alt+I save-selected-text command
 */
async function checkPendingPromptContent() {
  try {
    const { pendingPromptContent, pendingPromptTimestamp } = await chrome.storage.local.get([
      'pendingPromptContent',
      'pendingPromptTimestamp'
    ]);

    // Check if there's pending content and it's recent (within 5 seconds)
    if (pendingPromptContent && pendingPromptTimestamp &&
      (Date.now() - pendingPromptTimestamp) < 5000) {
      // Clear the pending content
      await chrome.storage.local.remove(['pendingPromptContent', 'pendingPromptTimestamp']);

      // Open modal with the content pre-filled
      openModalWithContent(pendingPromptContent);
    }
  } catch (_error) {
    // Silent fail - not critical if pending content check fails
  }
}

/**
 * Open modal with pre-filled content (for Alt+I feature)
 */
function openModalWithContent(content) {
  editingPromptId = null;

  elements.modalTitle.textContent = getMessage('addPrompt');
  elements.promptTitle.value = '';
  elements.promptContent.value = content;
  elements.promptShortcut.value = '';

  elements.editModal.classList.remove('hidden');
  elements.promptTitle.focus();
}

/**
 * Cache DOM element references
 */
function cacheElements() {
  elements.searchInput = document.getElementById('search-input');
  elements.promptList = document.getElementById('prompt-list');
  elements.emptyState = document.getElementById('empty-state');
  elements.addBtn = document.getElementById('add-btn');
  elements.settingsBtn = document.getElementById('settings-btn');
  elements.editModal = document.getElementById('edit-modal');
  elements.modalTitle = document.getElementById('modal-title');
  elements.modalClose = document.getElementById('modal-close');
  elements.promptForm = document.getElementById('prompt-form');
  elements.promptTitle = document.getElementById('prompt-title');
  elements.promptContent = document.getElementById('prompt-content');
  elements.promptShortcut = document.getElementById('prompt-shortcut');
  elements.cancelBtn = document.getElementById('cancel-btn');
  elements.settingsPanel = document.getElementById('settings-panel');
  elements.settingsClose = document.getElementById('settings-close');
  elements.settingLanguage = document.getElementById('setting-language');
  elements.settingTheme = document.getElementById('setting-theme');
  elements.settingSort = document.getElementById('setting-sort');
}

/**
 * Load prompts and settings from storage
 */
async function loadData() {
  prompts = await StorageManager.getPrompts();
  settings = await StorageManager.getSettings();

  // Apply settings to UI
  elements.settingLanguage.value = settings.language;
  elements.settingTheme.value = settings.theme;
  elements.settingSort.value = settings.sortBy;
}

/**
 * Apply theme to document
 */
function applyTheme(theme) {
  if (theme === 'system') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }
}

/**
 * Render the prompt list
 */
function renderPrompts() {
  const searchQuery = elements.searchInput.value;
  let displayPrompts = filterPrompts(prompts, searchQuery);
  displayPrompts = sortPrompts(displayPrompts, settings.sortBy);

  if (displayPrompts.length === 0) {
    elements.promptList.classList.add('hidden');
    elements.emptyState.classList.remove('hidden');
    return;
  }

  elements.promptList.classList.remove('hidden');
  elements.emptyState.classList.add('hidden');

  elements.promptList.innerHTML = displayPrompts.map((prompt, index) => `
    <div class="prompt-item${index === selectedIndex ? ' selected' : ''}" 
         data-id="${prompt.id}" 
         data-index="${index}">
      <div class="prompt-info">
        <div class="prompt-title">${escapeHtml(prompt.title)}</div>
        <div class="prompt-preview">${escapeHtml(prompt.content.substring(0, 50))}${prompt.content.length > 50 ? '...' : ''}</div>
      </div>
      <div class="prompt-meta">
        ${prompt.shortcut ? `<span class="shortcut-badge">${escapeHtml(prompt.shortcut)}</span>` : ''}
        ${prompt.usageCount > 0 ? `<span class="usage-badge">${prompt.usageCount}×</span>` : ''}
      </div>
      <div class="prompt-actions">
        <button class="action-btn edit-btn" data-id="${prompt.id}" title="Edit">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
        </button>
        <button class="action-btn delete delete-btn" data-id="${prompt.id}" title="Delete">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    </div>
  `).join('');
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  // Search
  elements.searchInput.addEventListener('input', () => {
    selectedIndex = -1;
    renderPrompts();
  });

  // Add button
  elements.addBtn.addEventListener('click', () => openModal());

  // Settings button
  elements.settingsBtn.addEventListener('click', () => {
    elements.settingsPanel.classList.remove('hidden');
  });

  // Settings close
  elements.settingsClose.addEventListener('click', () => {
    elements.settingsPanel.classList.add('hidden');
  });

  // Modal close
  elements.modalClose.addEventListener('click', closeModal);
  elements.cancelBtn.addEventListener('click', closeModal);

  // Modal backdrop click
  elements.editModal.addEventListener('click', (e) => {
    if (e.target === elements.editModal) {
      closeModal();
    }
  });

  // Form submit
  elements.promptForm.addEventListener('submit', handleFormSubmit);

  // Prompt list click
  elements.promptList.addEventListener('click', handlePromptClick);

  // Settings changes
  elements.settingLanguage.addEventListener('change', async (e) => {
    await StorageManager.saveSettings({ language: e.target.value });
  });

  elements.settingTheme.addEventListener('change', async (e) => {
    const theme = e.target.value;
    await StorageManager.saveSettings({ theme });
    applyTheme(theme);
  });

  elements.settingSort.addEventListener('change', async (e) => {
    settings.sortBy = e.target.value;
    await StorageManager.saveSettings({ sortBy: e.target.value });
    renderPrompts();
  });

  // Keyboard navigation
  document.addEventListener('keydown', handleKeyDown);
}

/**
 * Handle prompt list clicks
 */
function handlePromptClick(e) {
  const promptItem = e.target.closest('.prompt-item');
  if (!promptItem) { return; }

  const promptId = promptItem.dataset.id;

  // Edit button
  if (e.target.closest('.edit-btn')) {
    const prompt = prompts.find(p => p.id === promptId);
    openModal(prompt);
    return;
  }

  // Delete button
  if (e.target.closest('.delete-btn')) {
    deletePrompt(promptId);
    return;
  }

  // Click on prompt - insert to ChatGPT
  insertPrompt(promptId);
}

/**
 * Open the edit / add modal
 */
function openModal(prompt = null) {
  editingPromptId = prompt?.id || null;

  elements.modalTitle.textContent = prompt
    ? getMessage('editPrompt')
    : getMessage('addPrompt');

  elements.promptTitle.value = prompt?.title || '';
  elements.promptContent.value = prompt?.content || '';
  elements.promptShortcut.value = prompt?.shortcut || '';

  elements.editModal.classList.remove('hidden');
  elements.promptTitle.focus();
}

/**
 * Close the modal
 */
function closeModal() {
  elements.editModal.classList.add('hidden');
  editingPromptId = null;
  elements.promptForm.reset();
}

/**
 * Handle form submission
 */
async function handleFormSubmit(e) {
  e.preventDefault();

  const title = elements.promptTitle.value.trim();
  const content = elements.promptContent.value.trim();
  const shortcut = elements.promptShortcut.value.trim();

  // Content is required
  if (!content) {
    elements.promptContent.focus();
    return;
  }

  // Auto-generate title if not provided
  const finalTitle = title || content.substring(0, 30) + (content.length > 30 ? '...' : '');

  const promptData = {
    title: finalTitle,
    content: content,
    shortcut: shortcut
  };

  if (editingPromptId) {
    promptData.id = editingPromptId;
  }

  prompts = await StorageManager.savePrompt(promptData);
  closeModal();
  renderPrompts();
}

/**
 * Delete a prompt
 */
async function deletePrompt(promptId) {
  if (!confirm(getMessage('confirmDelete'))) {
    return;
  }

  prompts = await StorageManager.deletePrompt(promptId);
  renderPrompts();
}

/**
 * Insert prompt into ChatGPT
 */
async function insertPrompt(promptId) {
  const prompt = prompts.find(p => p.id === promptId);
  if (!prompt) { return; }

  try {
    // Get the active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab?.url?.includes('chatgpt.com') && !tab?.url?.includes('chat.openai.com')) {
      // Not on ChatGPT - copy to clipboard instead
      await navigator.clipboard.writeText(prompt.content);
      showToast(getMessage('promptInserted') + ' (Copied)');
    } else {
      // Send message to content script
      await chrome.tabs.sendMessage(tab.id, {
        action: 'insertPrompt',
        prompt: prompt
      });

      // Increment usage
      await StorageManager.incrementUsage(promptId);
      await StorageManager.incrementTotalInsertions();

      // Refresh prompts to update usage count
      prompts = await StorageManager.getPrompts();
      renderPrompts();
    }

    // Close popup
    window.close();
  } catch (error) {
    Logger.error('Insert prompt error:', error);
    // Fallback: copy to clipboard
    try {
      await navigator.clipboard.writeText(prompt.content);
      showToast('Copied to clipboard');
      window.close();
    } catch (clipError) {
      Logger.error('Clipboard error:', clipError);
    }
  }
}

/**
 * Handle keyboard navigation
 */
function handleKeyDown(e) {
  const items = elements.promptList.querySelectorAll('.prompt-item');

  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault();
      selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
      updateSelection();
      break;

    case 'ArrowUp':
      e.preventDefault();
      selectedIndex = Math.max(selectedIndex - 1, -1);
      updateSelection();
      break;

    case 'Enter':
      if (selectedIndex >= 0 && items[selectedIndex]) {
        e.preventDefault();
        const promptId = items[selectedIndex].dataset.id;
        insertPrompt(promptId);
      }
      break;

    case 'Escape':
      if (!elements.editModal.classList.contains('hidden')) {
        closeModal();
      } else if (!elements.settingsPanel.classList.contains('hidden')) {
        elements.settingsPanel.classList.add('hidden');
      } else {
        window.close();
      }
      break;
  }

  // Quick insert: Ctrl+1-9
  if (e.ctrlKey && e.key >= '1' && e.key <= '9') {
    e.preventDefault();
    const index = parseInt(e.key) - 1;
    if (items[index]) {
      insertPrompt(items[index].dataset.id);
    }
  }
}

/**
 * Update visual selection
 */
function updateSelection() {
  const items = elements.promptList.querySelectorAll('.prompt-item');
  items.forEach((item, index) => {
    item.classList.toggle('selected', index === selectedIndex);
  });

  // Scroll into view
  if (selectedIndex >= 0 && items[selectedIndex]) {
    items[selectedIndex].scrollIntoView({ block: 'nearest' });
  }
}

/**
 * Show a toast notification
 */
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 60px;
    left: 50%;
    transform: translateX(-50%);
    padding: 8px 16px;
    background: var(--text-primary);
    color: var(--bg-primary);
    border-radius: 6px;
    font-size: 13px;
    z-index: 200;
    animation: fadeIn 0.2s ease;
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2000);
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);
