/**
 * QuickPrompt Content Script
 * Injects embedded UI into ChatGPT pages
 */

// DOM Selectors with fallbacks for ChatGPT's changing DOM
const DOM_SELECTORS = {
  textArea: [
    '#prompt-textarea',
    'textarea[data-id="root"]',
    'textarea[placeholder*="Send a message"]',
    'textarea[placeholder*="Message"]',
    'div[contenteditable="true"][data-placeholder]',
    'div[contenteditable="true"]'
  ],
  sendButton: [
    'button[data-testid="send-button"]',
    'button[aria-label*="Send"]',
    'form button[type="submit"]'
  ],
  mainContainer: [
    'main',
    '#__next main',
    '.flex-1.overflow-hidden'
  ]
};

// State
let panelVisible = false;
let prompts = [];
const _settings = {};

/**
 * Find element using fallback selectors
 */
function findElement(selectorList) {
  for (const selector of selectorList) {
    const element = document.querySelector(selector);
    if (element) { return element; }
  }
  return null;
}

/**
 * Create and inject the QuickPrompt panel
 */
function injectPanel() {
  // Check if already exists
  if (document.getElementById('quickprompt-container')) { return; }

  // Create container
  const container = document.createElement('div');
  container.id = 'quickprompt-container';

  // Create Shadow DOM for style isolation
  const shadow = container.attachShadow({ mode: 'open' });

  // Inject styles
  const style = document.createElement('style');
  style.textContent = getPanelStyles();
  shadow.appendChild(style);

  // Create toggle button
  const toggleBtn = document.createElement('button');
  toggleBtn.className = 'toggle-btn';
  toggleBtn.innerHTML = '⚡';
  toggleBtn.title = 'QuickPrompt (Ctrl+Shift+O)';
  toggleBtn.addEventListener('click', () => togglePanel(shadow));
  shadow.appendChild(toggleBtn);

  // Create panel
  const panel = document.createElement('div');
  panel.className = 'panel hidden';
  panel.innerHTML = `
    <div class="header">
      <span class="title">⚡ QuickPrompt</span>
      <button class="close-btn">×</button>
    </div>
    <input type="text" class="search-input" placeholder="Search prompts...">
    <div class="prompt-list"></div>
  `;

  shadow.appendChild(panel);
  document.body.appendChild(container);

  // Setup panel events
  setupPanelEvents(shadow);

  // Load and render prompts
  loadPrompts(shadow);
}

/**
 * Get panel CSS styles
 */
function getPanelStyles() {
  return `
    :host {
      --primary: #667eea;
      --primary-dark: #5a67d8;
      --secondary: #764ba2;
      --bg: #ffffff;
      --bg-hover: #f5f7fa;
      --text: #1a1a2e;
      --text-secondary: #6b7280;
      --border: #e5e7eb;
      --shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }
    
    @media (prefers-color-scheme: dark) {
      :host {
        --bg: #1a1a2e;
        --bg-hover: #252542;
        --text: #f0f0f5;
        --text-secondary: #a0a3b1;
        --border: #2d2d44;
      }
    }
    
    .toggle-btn {
      position: fixed;
      top: 80px;
      right: 0;
      width: 36px;
      height: 36px;
      background: linear-gradient(135deg, var(--primary), var(--secondary));
      border: none;
      border-radius: 8px 0 0 8px;
      color: white;
      font-size: 16px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: -2px 2px 8px rgba(0, 0, 0, 0.15);
      z-index: 10000;
      transition: transform 0.2s ease, background 0.2s ease;
    }
    
    .toggle-btn:hover {
      transform: translateX(-2px);
    }
    
    .toggle-btn.active {
      background: var(--secondary);
    }
    
    .panel {
      position: fixed;
      top: 80px;
      right: 20px;
      width: 320px;
      max-height: 450px;
      background: var(--bg);
      border-radius: 12px;
      box-shadow: var(--shadow);
      overflow: hidden;
      z-index: 10001;
      display: flex;
      flex-direction: column;
      transition: transform 0.2s ease, opacity 0.2s ease;
    }
    
    .panel.hidden {
      transform: translateX(100%) translateX(40px);
      opacity: 0;
      pointer-events: none;
    }
    
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 16px;
      background: linear-gradient(135deg, var(--primary), var(--secondary));
      color: white;
    }
    
    .title {
      font-weight: 600;
      font-size: 14px;
    }
    
    .close-btn {
      width: 24px;
      height: 24px;
      background: rgba(255,255,255,0.2);
      border: none;
      border-radius: 4px;
      color: white;
      font-size: 16px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .close-btn:hover {
      background: rgba(255,255,255,0.3);
    }
    
    .search-input {
      width: 100%;
      padding: 10px 16px;
      border: none;
      border-bottom: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      font-size: 13px;
      outline: none;
    }
    
    .search-input::placeholder {
      color: var(--text-secondary);
    }
    
    .prompt-list {
      flex: 1;
      overflow-y: auto;
      max-height: 300px;
    }
    
    .prompt-item {
      display: flex;
      align-items: center;
      padding: 10px 16px;
      cursor: pointer;
      border-bottom: 1px solid var(--border);
      transition: background 0.1s ease;
    }
    
    .prompt-item:hover,
    .prompt-item.selected {
      background: var(--bg-hover);
    }
    
    .prompt-item.selected {
      border-left: 3px solid var(--primary);
      padding-left: 13px;
    }
    
    .prompt-info {
      flex: 1;
      min-width: 0;
    }
    
    .prompt-title {
      font-size: 13px;
      font-weight: 500;
      color: var(--text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    .prompt-preview {
      font-size: 11px;
      color: var(--text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-top: 2px;
    }
    
    .shortcut-badge {
      background: linear-gradient(135deg, rgba(102, 126, 234, 0.15), rgba(118, 75, 162, 0.15));
      color: var(--primary);
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 600;
      margin-left: 8px;
      flex-shrink: 0;
    }
    
    .shortcuts-hint {
      padding: 8px 16px;
      background: var(--bg-hover);
      font-size: 10px;
      color: var(--text-secondary);
      text-align: center;
      border-top: 1px solid var(--border);
    }
    
    .shortcuts-hint kbd {
      display: inline-block;
      padding: 1px 4px;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 3px;
      font-family: inherit;
      font-size: 9px;
      margin: 0 2px;
    }
    
    .empty-state {
      padding: 32px 16px;
      text-align: center;
      color: var(--text-secondary);
      font-size: 13px;
    }
    
    .toast {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      padding: 8px 16px;
      background: var(--text);
      color: var(--bg);
      border-radius: 6px;
      font-size: 12px;
      z-index: 10002;
      animation: slideUp 0.2s ease;
    }
    
    @keyframes slideUp {
      from { opacity: 0; transform: translateX(-50%) translateY(10px); }
      to { opacity: 1; transform: translateX(-50%) translateY(0); }
    }
    
    .prompt-list::-webkit-scrollbar {
      width: 6px;
    }
    
    .prompt-list::-webkit-scrollbar-track {
      background: transparent;
    }
    
    .prompt-list::-webkit-scrollbar-thumb {
      background: var(--border);
      border-radius: 3px;
    }
  `;
}

/**
 * Setup panel event listeners
 */
function setupPanelEvents(shadow) {
  const panel = shadow.querySelector('.panel');
  const closeBtn = shadow.querySelector('.close-btn');
  const searchInput = shadow.querySelector('.search-input');
  const promptList = shadow.querySelector('.prompt-list');

  let selectedIndex = -1;

  // Close button
  closeBtn.addEventListener('click', () => {
    panel.classList.add('hidden');
    shadow.querySelector('.toggle-btn').classList.remove('active');
    panelVisible = false;
  });

  // Search input
  searchInput.addEventListener('input', () => {
    selectedIndex = -1;
    renderPromptList(shadow, searchInput.value);
  });

  // Keyboard navigation
  searchInput.addEventListener('keydown', (e) => {
    const items = promptList.querySelectorAll('.prompt-item');

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
        updateSelection(items, selectedIndex);
        break;

      case 'ArrowUp':
        e.preventDefault();
        selectedIndex = Math.max(selectedIndex - 1, 0);
        updateSelection(items, selectedIndex);
        break;

      case 'Enter':
        e.preventDefault();
        if (items[selectedIndex]) {
          insertPromptToChat(items[selectedIndex].dataset.id);
        }
        break;

      case 'Escape':
        e.preventDefault();
        panel.classList.add('hidden');
        shadow.querySelector('.toggle-btn').classList.remove('active');
        panelVisible = false;
        break;
    }
  });

  // Prompt item click
  promptList.addEventListener('click', (e) => {
    const item = e.target.closest('.prompt-item');
    if (item) {
      insertPromptToChat(item.dataset.id);
    }
  });
}

/**
 * Update selection highlight
 */
function updateSelection(items, selectedIndex) {
  items.forEach((item, index) => {
    item.classList.toggle('selected', index === selectedIndex);
  });

  if (items[selectedIndex]) {
    items[selectedIndex].scrollIntoView({ block: 'nearest' });
  }
}

/**
 * Toggle panel visibility
 */
function togglePanel(shadow) {
  const panel = shadow.querySelector('.panel');
  const toggleBtn = shadow.querySelector('.toggle-btn');
  const searchInput = shadow.querySelector('.search-input');

  panelVisible = !panelVisible;
  panel.classList.toggle('hidden', !panelVisible);
  toggleBtn.classList.toggle('active', panelVisible);

  if (panelVisible) {
    loadPrompts(shadow);
    searchInput.value = '';
    searchInput.focus();
  }
}

/**
 * Load prompts from storage
 */
async function loadPrompts(shadow) {
  try {
    const { prompts: storedPrompts = [] } = await chrome.storage.local.get('prompts');
    prompts = storedPrompts;
    renderPromptList(shadow);
  } catch (_error) {
    // Silent fail - log not possible in content script without polluting global
  }
}

/**
 * Render the prompt list
 */
function renderPromptList(shadow, searchQuery = '') {
  const promptList = shadow.querySelector('.prompt-list');

  let filtered = prompts;
  if (searchQuery.trim()) {
    const query = searchQuery.toLowerCase();
    filtered = prompts.filter(p =>
      p.title.toLowerCase().includes(query) ||
      p.content.toLowerCase().includes(query) ||
      (p.shortcut && p.shortcut.toLowerCase().includes(query))
    );
  }

  // Sort by usage
  filtered.sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0));

  if (filtered.length === 0) {
    promptList.innerHTML = '<div class="empty-state">No prompts found</div>';
    return;
  }

  promptList.innerHTML = filtered.map(prompt => `
    <div class="prompt-item" data-id="${prompt.id}">
      <div class="prompt-info">
        <div class="prompt-title">${escapeHtml(prompt.title)}</div>
        <div class="prompt-preview">${escapeHtml(prompt.content.substring(0, 40))}...</div>
      </div>
      ${prompt.shortcut ? `<span class="shortcut-badge">${escapeHtml(prompt.shortcut)}</span>` : ''}
    </div>
  `).join('');
}

/**
 * Insert prompt into ChatGPT input
 */
async function insertPromptToChat(promptId) {
  const prompt = prompts.find(p => p.id === promptId);
  if (!prompt) { return; }

  const textArea = findElement(DOM_SELECTORS.textArea);
  if (!textArea) {
    showToast('Could not find ChatGPT input field');
    return;
  }

  try {
    if (textArea.tagName === 'TEXTAREA') {
      // Standard textarea
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        'value'
      ).set;
      nativeInputValueSetter.call(textArea, prompt.content);
    } else if (textArea.contentEditable === 'true') {
      // Contenteditable div (newer ChatGPT UI)
      textArea.textContent = prompt.content;

      // Move cursor to end
      const range = document.createRange();
      const sel = window.getSelection();
      range.selectNodeContents(textArea);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    }

    // Dispatch input event to trigger React state update
    textArea.dispatchEvent(new Event('input', { bubbles: true }));

    // Focus the input
    textArea.focus();

    // Increment usage count
    await incrementPromptUsage(promptId);

    // Show feedback
    showToast('Prompt inserted!');

    // Hide panel
    const container = document.getElementById('quickprompt-container');
    if (container?.shadowRoot) {
      const panel = container.shadowRoot.querySelector('.panel');
      const toggleBtn = container.shadowRoot.querySelector('.toggle-btn');
      if (panel) {
        panel.classList.add('hidden');
        toggleBtn?.classList.remove('active');
        panelVisible = false;
      }
    }
  } catch (_error) {
    showToast('Failed to insert prompt');
  }
}

/**
 * Increment usage count for a prompt
 */
async function incrementPromptUsage(promptId) {
  try {
    const { prompts: storedPrompts = [] } = await chrome.storage.local.get('prompts');
    const prompt = storedPrompts.find(p => p.id === promptId);
    if (prompt) {
      prompt.usageCount = (prompt.usageCount || 0) + 1;
      prompt.lastUsedAt = Date.now();
      await chrome.storage.local.set({ prompts: storedPrompts });
      prompts = storedPrompts;
    }
  } catch (_error) {
    // Silent fail - usage increment is not critical
  }
}

/**
 * Show toast notification
 */
function showToast(message) {
  const container = document.getElementById('quickprompt-container');
  if (!container?.shadowRoot) { return; }

  const shadow = container.shadowRoot;

  // Remove existing toast
  const existingToast = shadow.querySelector('.toast');
  if (existingToast) { existingToast.remove(); }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  shadow.appendChild(toast);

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

/**
 * Handle messages from popup/background
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'togglePanel') {
    const container = document.getElementById('quickprompt-container');
    if (container?.shadowRoot) {
      togglePanel(container.shadowRoot);
    }
    sendResponse({ success: true });
  } else if (message.action === 'insertPrompt') {
    insertPromptToChat(message.prompt.id);
    sendResponse({ success: true });
  } else if (message.action === 'getSelectedText') {
    const selectedText = window.getSelection().toString().trim();
    sendResponse({ selectedText });
  }
  return true;
});

/**
 * Observe DOM changes to re-inject panel if removed
 */
const observer = new MutationObserver(() => {
  if (!document.getElementById('quickprompt-container')) {
    injectPanel();
  }
});

// ===== SLASH COMMAND FEATURE =====

let slashMenuVisible = false;
let slashMenuElement = null;
let slashSelectedIndex = 0;
let slashFilteredPrompts = [];

/**
 * Create slash command autocomplete menu
 */
function createSlashMenu() {
  if (slashMenuElement) { return slashMenuElement; }

  const menu = document.createElement('div');
  menu.id = 'quickprompt-slash-menu';
  menu.style.cssText = `
        position: fixed;
        z-index: 10001;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
        max-height: 240px;
        min-width: 280px;
        overflow-y: auto;
        display: none;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    `;

  document.body.appendChild(menu);
  slashMenuElement = menu;
  return menu;
}

/**
 * Position slash menu near the input
 */
function positionSlashMenu(textArea) {
  if (!slashMenuElement) { return; }
  const rect = textArea.getBoundingClientRect();
  slashMenuElement.style.bottom = `${window.innerHeight - rect.top + 8}px`;
  slashMenuElement.style.left = `${rect.left}px`;
  slashMenuElement.style.width = `${Math.min(rect.width, 400)}px`;
}

/**
 * Render slash menu items
 */
function renderSlashMenu(filtered) {
  if (!slashMenuElement) { createSlashMenu(); }
  slashFilteredPrompts = filtered;

  if (filtered.length === 0) {
    slashMenuElement.style.display = 'none';
    slashMenuVisible = false;
    return;
  }

  slashMenuElement.innerHTML = filtered.map((prompt, index) => `
        <div class="slash-item" data-index="${index}" style="
            padding: 12px 16px;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 12px;
            border-bottom: 1px solid #f1f5f9;
            background: ${index === slashSelectedIndex ? '#f1f5f9' : 'transparent'};
            transition: background 0.1s;
        ">
            <span style="
                background: linear-gradient(135deg, #6366f1, #8b5cf6);
                color: white;
                padding: 4px 8px;
                border-radius: 6px;
                font-size: 12px;
                font-weight: 600;
            ">/${prompt.shortcut || '?'}</span>
            <div style="flex: 1; min-width: 0;">
                <div style="font-weight: 500; color: #0f172a; font-size: 14px;">${escapeHtml(prompt.title)}</div>
                <div style="font-size: 12px; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                    ${escapeHtml(prompt.content.substring(0, 50))}...
                </div>
            </div>
        </div>
    `).join('');

  slashMenuElement.style.display = 'block';
  slashMenuVisible = true;

  // Add click handlers
  slashMenuElement.querySelectorAll('.slash-item').forEach(item => {
    item.addEventListener('click', () => {
      const idx = parseInt(item.dataset.index);
      selectSlashItem(idx);
    });
    item.addEventListener('mouseenter', () => {
      slashSelectedIndex = parseInt(item.dataset.index);
      updateSlashSelection();
    });
  });
}

/**
 * Update slash menu selection highlight
 */
function updateSlashSelection() {
  if (!slashMenuElement) { return; }
  slashMenuElement.querySelectorAll('.slash-item').forEach((item, index) => {
    item.style.background = index === slashSelectedIndex ? '#f1f5f9' : 'transparent';
  });
  // Scroll into view
  const selectedItem = slashMenuElement.querySelector(`[data-index="${slashSelectedIndex}"]`);
  if (selectedItem) {
    selectedItem.scrollIntoView({ block: 'nearest' });
  }
}

/**
 * Select and insert slash command item
 */
async function selectSlashItem(index) {
  const prompt = slashFilteredPrompts[index];
  if (!prompt) { return; }

  const textArea = findElement(DOM_SELECTORS.textArea);
  if (!textArea) { return; }

  // Get current text and find the slash command to replace
  let currentText = '';
  if (textArea.tagName === 'TEXTAREA') {
    currentText = textArea.value;
  } else if (textArea.contentEditable === 'true') {
    currentText = textArea.textContent || textArea.innerText;
  }

  // Replace /shortcut with prompt content
  const slashMatch = currentText.match(/\/(\w*)$/);
  if (slashMatch) {
    const newText = currentText.slice(0, -slashMatch[0].length) + prompt.content;

    if (textArea.tagName === 'TEXTAREA') {
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        'value'
      ).set;
      nativeInputValueSetter.call(textArea, newText);
    } else if (textArea.contentEditable === 'true') {
      textArea.textContent = newText;
      // Move cursor to end
      const range = document.createRange();
      const sel = window.getSelection();
      range.selectNodeContents(textArea);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    }

    textArea.dispatchEvent(new Event('input', { bubbles: true }));
    textArea.focus();

    // Increment usage
    await incrementPromptUsage(prompt.id);
    showToast(`/${prompt.shortcut} → ${prompt.title}`);
  }

  hideSlashMenu();
}

/**
 * Hide slash menu
 */
function hideSlashMenu() {
  if (slashMenuElement) {
    slashMenuElement.style.display = 'none';
  }
  slashMenuVisible = false;
  slashSelectedIndex = 0;
}

/**
 * Handle input for slash commands
 */
function handleSlashInput(e) {
  const textArea = e.target;
  let text = '';

  if (textArea.tagName === 'TEXTAREA') {
    text = textArea.value;
  } else if (textArea.contentEditable === 'true') {
    text = textArea.textContent || textArea.innerText;
  }

  // Check for slash command pattern at the end
  const slashMatch = text.match(/\/(\w*)$/);

  if (slashMatch) {
    const query = slashMatch[1].toLowerCase();

    // Filter prompts by shortcut
    const filtered = prompts.filter(p =>
      p.shortcut && p.shortcut.toLowerCase().startsWith(query)
    );

    if (filtered.length > 0) {
      slashSelectedIndex = 0;
      positionSlashMenu(textArea);
      renderSlashMenu(filtered);
    } else {
      hideSlashMenu();
    }
  } else {
    hideSlashMenu();
  }
}

/**
 * Handle keydown for slash menu navigation
 */
function handleSlashKeydown(e) {
  if (!slashMenuVisible) { return; }

  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault();
      e.stopPropagation();
      slashSelectedIndex = Math.min(slashSelectedIndex + 1, slashFilteredPrompts.length - 1);
      updateSlashSelection();
      break;

    case 'ArrowUp':
      e.preventDefault();
      e.stopPropagation();
      slashSelectedIndex = Math.max(slashSelectedIndex - 1, 0);
      updateSlashSelection();
      break;

    case 'Enter':
    case 'Tab':
      e.preventDefault();
      e.stopPropagation();
      selectSlashItem(slashSelectedIndex);
      break;

    case 'Escape':
      e.preventDefault();
      hideSlashMenu();
      break;
  }
}

/**
 * Setup slash command listeners
 */
function setupSlashCommands() {
  // Create menu element
  createSlashMenu();

  // Watch for input changes using event delegation
  document.addEventListener('input', (e) => {
    const textArea = findElement(DOM_SELECTORS.textArea);
    if (textArea && (e.target === textArea || textArea.contains(e.target))) {
      handleSlashInput({ target: textArea });
    }
  }, true);

  // Handle keydown for navigation
  document.addEventListener('keydown', (e) => {
    if (slashMenuVisible) {
      handleSlashKeydown(e);
    }
  }, true);

  // Hide menu on click outside
  document.addEventListener('click', (e) => {
    if (slashMenuVisible && !slashMenuElement?.contains(e.target)) {
      const textArea = findElement(DOM_SELECTORS.textArea);
      if (textArea && !textArea.contains(e.target)) {
        hideSlashMenu();
      }
    }
  });
}

// ===== END SLASH COMMAND FEATURE =====

// Initialize
function init() {
  injectPanel();
  setupSlashCommands();

  observer.observe(document.body, {
    childList: true,
    subtree: false
  });
}

// Wait for page to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
