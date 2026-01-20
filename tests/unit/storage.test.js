/**
 * Unit Tests for StorageManager
 */

import { StorageManager } from '../../src/utils/storage.js';

describe('StorageManager', () => {
  describe('getPrompts', () => {
    it('returns empty array when no prompts exist', async () => {
      const result = await StorageManager.getPrompts();
      expect(result).toEqual([]);
    });

    it('returns stored prompts', async () => {
      const mockPrompts = [
        { id: '1', title: 'Test', content: 'Hello' },
        { id: '2', title: 'Test 2', content: 'World' }
      ];
      chrome.storage.local.data.prompts = mockPrompts;

      const result = await StorageManager.getPrompts();
      expect(result).toEqual(mockPrompts);
    });
  });

  describe('savePrompt', () => {
    it('creates new prompt with ID and timestamps', async () => {
      const newPrompt = { title: 'New Prompt', content: 'Test content' };

      const result = await StorageManager.savePrompt(newPrompt);

      expect(result.length).toBe(1);
      expect(result[0]).toMatchObject({
        title: 'New Prompt',
        content: 'Test content',
        usageCount: 0
      });
      expect(result[0].id).toBeDefined();
      expect(result[0].createdAt).toBeDefined();
      expect(result[0].updatedAt).toBeDefined();
    });

    it('updates existing prompt', async () => {
      const existingPrompt = {
        id: '123',
        title: 'Old Title',
        content: 'Old content',
        createdAt: 1000,
        updatedAt: 1000
      };
      chrome.storage.local.data.prompts = [existingPrompt];

      const result = await StorageManager.savePrompt({
        id: '123',
        title: 'Updated Title'
      });

      expect(result.length).toBe(1);
      expect(result[0].title).toBe('Updated Title');
      expect(result[0].content).toBe('Old content');
      expect(result[0].updatedAt).toBeGreaterThan(1000);
    });

    it('does not duplicate prompts when updating', async () => {
      chrome.storage.local.data.prompts = [
        { id: '1', title: 'First' },
        { id: '2', title: 'Second' }
      ];

      await StorageManager.savePrompt({ id: '1', title: 'Updated First' });

      const prompts = chrome.storage.local.data.prompts;
      expect(prompts.length).toBe(2);
    });
  });

  describe('deletePrompt', () => {
    it('removes prompt by ID', async () => {
      chrome.storage.local.data.prompts = [
        { id: '1', title: 'Keep' },
        { id: '2', title: 'Delete' }
      ];

      const result = await StorageManager.deletePrompt('2');

      expect(result.length).toBe(1);
      expect(result[0].id).toBe('1');
    });

    it('returns unchanged array when ID not found', async () => {
      chrome.storage.local.data.prompts = [
        { id: '1', title: 'Test' }
      ];

      const result = await StorageManager.deletePrompt('nonexistent');

      expect(result.length).toBe(1);
    });
  });

  describe('incrementUsage', () => {
    it('increments usage count and updates lastUsedAt', async () => {
      const prompt = {
        id: '1',
        title: 'Test',
        usageCount: 5,
        lastUsedAt: null
      };
      chrome.storage.local.data.prompts = [prompt];

      await StorageManager.incrementUsage('1');

      const updated = chrome.storage.local.data.prompts[0];
      expect(updated.usageCount).toBe(6);
      expect(updated.lastUsedAt).toBeDefined();
      expect(updated.lastUsedAt).toBeGreaterThan(0);
    });

    it('does nothing when prompt not found', async () => {
      chrome.storage.local.data.prompts = [
        { id: '1', usageCount: 5 }
      ];

      await StorageManager.incrementUsage('nonexistent');

      expect(chrome.storage.local.data.prompts[0].usageCount).toBe(5);
    });
  });

  describe('getSettings', () => {
    it('returns default settings when none exist', async () => {
      const result = await StorageManager.getSettings();

      expect(result).toMatchObject({
        language: 'auto',
        theme: 'system',
        panelPosition: 'right',
        panelAutoHide: false,
        sortBy: 'usage'
      });
    });

    it('merges saved settings with defaults', async () => {
      chrome.storage.sync.data.settings = {
        theme: 'dark',
        sortBy: 'recent'
      };

      const result = await StorageManager.getSettings();

      expect(result.theme).toBe('dark');
      expect(result.sortBy).toBe('recent');
      expect(result.language).toBe('auto'); // Default value
    });
  });

  describe('saveSettings', () => {
    it('saves new settings', async () => {
      await StorageManager.saveSettings({ theme: 'dark' });

      expect(chrome.storage.sync.data.settings.theme).toBe('dark');
    });

    it('merges with existing settings', async () => {
      chrome.storage.sync.data.settings = { language: 'ja' };

      await StorageManager.saveSettings({ theme: 'dark' });

      const saved = chrome.storage.sync.data.settings;
      expect(saved.language).toBe('ja');
      expect(saved.theme).toBe('dark');
    });
  });

  describe('getStats', () => {
    it('returns default stats when none exist', async () => {
      const result = await StorageManager.getStats();
      expect(result).toEqual({ totalInsertions: 0 });
    });

    it('returns saved stats', async () => {
      chrome.storage.local.data.stats = { totalInsertions: 42 };

      const result = await StorageManager.getStats();
      expect(result.totalInsertions).toBe(42);
    });
  });

  describe('incrementTotalInsertions', () => {
    it('increments total insertions counter', async () => {
      chrome.storage.local.data.stats = { totalInsertions: 10 };

      await StorageManager.incrementTotalInsertions();

      expect(chrome.storage.local.data.stats.totalInsertions).toBe(11);
    });

    it('starts from 0 when no stats exist', async () => {
      await StorageManager.incrementTotalInsertions();

      expect(chrome.storage.local.data.stats.totalInsertions).toBe(1);
    });
  });
});
