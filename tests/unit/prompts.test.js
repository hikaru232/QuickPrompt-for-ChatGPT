/**
 * Unit Tests for Prompts Manager
 */

import {
  sortPrompts,
  filterPrompts,
  generatePromptId,
  validatePrompt,
  createPrompt,
  updatePrompt
} from '../../src/utils/prompts.js';

describe('sortPrompts', () => {
  const mockPrompts = [
    { id: '1', title: 'Alpha', usageCount: 5, lastUsedAt: 1000 },
    { id: '2', title: 'Beta', usageCount: 10, lastUsedAt: 3000 },
    { id: '3', title: 'Gamma', usageCount: 3, lastUsedAt: 2000 }
  ];

  describe('by usage', () => {
    it('sorts by usage count descending', () => {
      const result = sortPrompts(mockPrompts, 'usage');

      expect(result[0].id).toBe('2'); // 10 uses
      expect(result[1].id).toBe('1'); // 5 uses
      expect(result[2].id).toBe('3'); // 3 uses
    });

    it('handles prompts with no usageCount', () => {
      const prompts = [
        { id: '1', title: 'A' },
        { id: '2', title: 'B', usageCount: 5 }
      ];

      const result = sortPrompts(prompts, 'usage');
      expect(result[0].id).toBe('2');
    });
  });

  describe('by recent', () => {
    it('sorts by lastUsedAt descending', () => {
      const result = sortPrompts(mockPrompts, 'recent');

      expect(result[0].id).toBe('2'); // 3000
      expect(result[1].id).toBe('3'); // 2000
      expect(result[2].id).toBe('1'); // 1000
    });

    it('handles prompts with no lastUsedAt', () => {
      const prompts = [
        { id: '1', title: 'A' },
        { id: '2', title: 'B', lastUsedAt: 1000 }
      ];

      const result = sortPrompts(prompts, 'recent');
      expect(result[0].id).toBe('2');
    });
  });

  describe('by alphabetical', () => {
    it('sorts by title alphabetically', () => {
      const result = sortPrompts(mockPrompts, 'alphabetical');

      expect(result[0].title).toBe('Alpha');
      expect(result[1].title).toBe('Beta');
      expect(result[2].title).toBe('Gamma');
    });

    it('handles prompts with no title', () => {
      const prompts = [
        { id: '1' },
        { id: '2', title: 'Test' }
      ];

      const result = sortPrompts(prompts, 'alphabetical');
      expect(result.length).toBe(2);
    });
  });

  it('does not mutate original array', () => {
    const original = [...mockPrompts];
    sortPrompts(mockPrompts, 'usage');

    expect(mockPrompts).toEqual(original);
  });

  it('returns original order for unknown sort type', () => {
    const result = sortPrompts(mockPrompts, 'unknown');
    expect(result[0].id).toBe('1');
  });
});

describe('filterPrompts', () => {
  const mockPrompts = [
    { id: '1', title: 'Code Review', content: 'Review this code', shortcut: 'cr' },
    { id: '2', title: 'Explain', content: 'Explain like I am 5', shortcut: 'eli5' },
    { id: '3', title: 'Summarize', content: 'Please summarize', shortcut: 'sum' }
  ];

  it('returns all prompts when query is empty', () => {
    expect(filterPrompts(mockPrompts, '')).toEqual(mockPrompts);
    expect(filterPrompts(mockPrompts, null)).toEqual(mockPrompts);
    expect(filterPrompts(mockPrompts, '   ')).toEqual(mockPrompts);
  });

  it('filters by title', () => {
    const result = filterPrompts(mockPrompts, 'code');
    expect(result.length).toBe(1);
    expect(result[0].id).toBe('1');
  });

  it('filters by content', () => {
    const result = filterPrompts(mockPrompts, 'summarize');
    expect(result.length).toBe(1);
    expect(result[0].id).toBe('3');
  });

  it('filters by shortcut', () => {
    const result = filterPrompts(mockPrompts, 'eli5');
    expect(result.length).toBe(1);
    expect(result[0].id).toBe('2');
  });

  it('is case insensitive', () => {
    const result = filterPrompts(mockPrompts, 'CODE');
    expect(result.length).toBe(1);
  });

  it('trims search query', () => {
    const result = filterPrompts(mockPrompts, '  code  ');
    expect(result.length).toBe(1);
  });

  it('returns empty array when no matches', () => {
    const result = filterPrompts(mockPrompts, 'xyz123');
    expect(result).toEqual([]);
  });
});

describe('generatePromptId', () => {
  it('returns a string', () => {
    const id = generatePromptId();
    expect(typeof id).toBe('string');
  });

  it('returns unique IDs', () => {
    const ids = new Set();
    for (let i = 0; i < 100; i++) {
      ids.add(generatePromptId());
    }
    expect(ids.size).toBe(100);
  });
});

describe('validatePrompt', () => {
  it('validates successfully with required fields', () => {
    const result = validatePrompt({
      title: 'Valid Title',
      content: 'Valid content'
    });

    expect(result.isValid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('fails when title is missing', () => {
    const result = validatePrompt({ content: 'Content' });

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Title is required');
  });

  it('fails when title is empty', () => {
    const result = validatePrompt({ title: '   ', content: 'Content' });

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Title is required');
  });

  it('fails when title exceeds 50 characters', () => {
    const result = validatePrompt({
      title: 'A'.repeat(51),
      content: 'Content'
    });

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Title must be 50 characters or less');
  });

  it('fails when content is missing', () => {
    const result = validatePrompt({ title: 'Title' });

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Content is required');
  });

  it('fails when shortcut exceeds 10 characters', () => {
    const result = validatePrompt({
      title: 'Title',
      content: 'Content',
      shortcut: 'A'.repeat(11)
    });

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Shortcut must be 10 characters or less');
  });

  it('returns multiple errors when applicable', () => {
    const result = validatePrompt({
      title: '',
      content: '',
      shortcut: 'too-long-shortcut'
    });

    expect(result.isValid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(1);
  });
});

describe('createPrompt', () => {
  it('creates prompt with default values', () => {
    const prompt = createPrompt({
      title: 'Test',
      content: 'Content'
    });

    expect(prompt).toMatchObject({
      title: 'Test',
      content: 'Content',
      shortcut: '',
      usageCount: 0,
      lastUsedAt: null
    });
    expect(prompt.id).toBeDefined();
    expect(prompt.createdAt).toBeDefined();
    expect(prompt.updatedAt).toBeDefined();
  });

  it('overrides defaults with provided data', () => {
    const prompt = createPrompt({
      title: 'Test',
      content: 'Content',
      shortcut: 'my-shortcut',
      usageCount: 10
    });

    expect(prompt.shortcut).toBe('my-shortcut');
    // Note: usageCount is not overridden because it's set before spread
    expect(prompt.usageCount).toBe(10);
  });
});

describe('updatePrompt', () => {
  it('updates prompt and sets updatedAt', () => {
    const existing = {
      id: '123',
      title: 'Old',
      content: 'Old content',
      createdAt: 1000,
      updatedAt: 1000
    };

    const updated = updatePrompt(existing, { title: 'New' });

    expect(updated.id).toBe('123');
    expect(updated.title).toBe('New');
    expect(updated.content).toBe('Old content');
    expect(updated.createdAt).toBe(1000);
    expect(updated.updatedAt).toBeGreaterThan(1000);
  });

  it('preserves fields not in updates', () => {
    const existing = {
      id: '123',
      title: 'Title',
      content: 'Content',
      shortcut: 'sc'
    };

    const updated = updatePrompt(existing, { title: 'New Title' });

    expect(updated.shortcut).toBe('sc');
    expect(updated.content).toBe('Content');
  });
});
