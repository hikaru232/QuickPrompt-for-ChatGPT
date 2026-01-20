/**
 * QuickPrompt Background Service Worker
 * Handles extension commands and messaging
 */

import { Logger } from '../utils/logger.js';

// Handle keyboard commands
chrome.commands.onCommand.addListener(async (command) => {
  Logger.debug('Command received:', command);

  if (command === 'toggle-panel') {
    try {
      // Get the active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      // Check if we're on ChatGPT
      if (tab?.url?.includes('chatgpt.com') || tab?.url?.includes('chat.openai.com')) {
        // Send message to content script to toggle panel
        await chrome.tabs.sendMessage(tab.id, { action: 'togglePanel' });
      }
    } catch (error) {
      Logger.error('Toggle panel error:', error);
    }
  } else if (command === 'save-selected-text') {
    try {
      // Get the active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (tab?.id) {
        // Get selected text from the page
        const response = await chrome.tabs.sendMessage(tab.id, { action: 'getSelectedText' });
        const selectedText = response?.selectedText || '';

        // Store the selected text temporarily for the popup to retrieve
        await chrome.storage.local.set({
          pendingPromptContent: selectedText,
          pendingPromptTimestamp: Date.now()
        });

        // Open the popup
        await chrome.action.openPopup();
      }
    } catch (error) {
      Logger.error('Save selected text error:', error);
      // Fallback: just open the popup without selected text
      try {
        await chrome.action.openPopup();
      } catch (popupError) {
        Logger.error('Failed to open popup:', popupError);
      }
    }
  }
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  Logger.debug('Message received:', message);

  switch (message.action) {
    case 'getPrompts':
      chrome.storage.local.get('prompts').then(({ prompts = [] }) => {
        sendResponse({ prompts });
      });
      return true; // Async response

    case 'getSettings':
      chrome.storage.sync.get('settings').then(({ settings = {} }) => {
        sendResponse({ settings });
      });
      return true;

    default:
      sendResponse({ success: true });
  }
});

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    Logger.info('QuickPrompt installed!');

    // Detect Chrome UI language
    const uiLang = chrome.i18n.getUILanguage();
    const isJapanese = uiLang.startsWith('ja');

    // Sample prompts - Japanese
    const japaneseSamplePrompts = [
      {
        id: crypto.randomUUID(),
        title: 'わかりやすく説明して',
        content: '以下の内容を小学生にもわかるように、簡単な言葉で説明してください:\n\n',
        shortcut: 'easy',
        usageCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      },
      {
        id: crypto.randomUUID(),
        title: 'コードレビュー',
        content: '以下のコードをレビューして、改善点を提案してください:\n- コード品質\n- パフォーマンス\n- ベストプラクティス\n\n```\n\n```',
        shortcut: 'review',
        usageCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      },
      {
        id: crypto.randomUUID(),
        title: '要約して',
        content: '以下のテキストを箇条書きで要約し、重要なポイントをまとめてください:\n\n',
        shortcut: 'sum',
        usageCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      }
    ];

    // Sample prompts - English
    const englishSamplePrompts = [
      {
        id: crypto.randomUUID(),
        title: 'Explain Like I\'m 5',
        content: 'Explain the following concept in simple terms that a 5-year-old could understand:\n\n',
        shortcut: 'eli5',
        usageCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      },
      {
        id: crypto.randomUUID(),
        title: 'Code Review',
        content: 'Please review the following code and suggest improvements for:\n- Code quality\n- Performance\n- Best practices\n\n```\n\n```',
        shortcut: 'review',
        usageCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      },
      {
        id: crypto.randomUUID(),
        title: 'Summarize',
        content: 'Please summarize the following text in bullet points, highlighting the key takeaways:\n\n',
        shortcut: 'sum',
        usageCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      }
    ];

    // Use appropriate sample prompts based on language
    const samplePrompts = isJapanese ? japaneseSamplePrompts : englishSamplePrompts;

    chrome.storage.local.set({ prompts: samplePrompts });
    Logger.info(`Initialized with ${isJapanese ? 'Japanese' : 'English'} sample prompts`);
  }
});

// Log errors
self.addEventListener('error', (event) => {
  Logger.error('Service worker error:', event.error);
});
