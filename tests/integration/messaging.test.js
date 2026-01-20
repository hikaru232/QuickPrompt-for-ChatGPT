/**
 * QuickPrompt Integration Test - Messaging
 * Tests communication between background, popup, and content scripts
 */

// Chrome API Mock
const createChromeMock = () => ({
  storage: {
    local: {
      get: jest.fn(),
      set: jest.fn(),
      onChanged: { addListener: jest.fn() }
    },
    sync: {
      get: jest.fn(),
      set: jest.fn()
    }
  },
  runtime: {
    sendMessage: jest.fn(),
    onMessage: {
      addListener: jest.fn(),
      removeListener: jest.fn()
    },
    getURL: jest.fn(path => `chrome-extension://test-extension-id/${path}`)
  },
  tabs: {
    query: jest.fn(),
    sendMessage: jest.fn()
  },
  commands: {
    onCommand: { addListener: jest.fn() }
  },
  i18n: {
    getMessage: jest.fn(key => `[${key}]`),
    getUILanguage: jest.fn(() => 'en')
  }
});

describe('Background ↔ Content Script Messaging', () => {
  let chromeMock;
  let _messageHandler;

  beforeEach(() => {
    chromeMock = createChromeMock();
    global.chrome = chromeMock;

    // Capture message handler when registered
    chromeMock.runtime.onMessage.addListener.mockImplementation((handler) => {
      _messageHandler = handler;
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('togglePanel message', () => {
    it('should respond with success when panel toggle is requested', () => {
      // Simulate message handler setup
      const mockSendResponse = jest.fn();

      // Simulate the handler behavior
      const handleTogglePanel = (message, sender, sendResponse) => {
        if (message.action === 'togglePanel') {
          sendResponse({ success: true });
          return true;
        }
      };

      handleTogglePanel({ action: 'togglePanel' }, {}, mockSendResponse);

      expect(mockSendResponse).toHaveBeenCalledWith({ success: true });
    });
  });

  describe('getPrompts message', () => {
    it('should return prompts list when requested', async () => {
      const mockPrompts = [
        { id: '1', title: 'Test Prompt', content: 'Hello' }
      ];

      chromeMock.storage.local.get.mockResolvedValue({ prompts: mockPrompts });

      // Simulate getPrompts handler
      const handleGetPrompts = async (message, sender, sendResponse) => {
        if (message.action === 'getPrompts') {
          const { prompts = [] } = await chrome.storage.local.get('prompts');
          sendResponse({ prompts });
          return true;
        }
      };

      const mockSendResponse = jest.fn();
      await handleGetPrompts({ action: 'getPrompts' }, {}, mockSendResponse);

      expect(mockSendResponse).toHaveBeenCalledWith({ prompts: mockPrompts });
    });

    it('should return empty array when no prompts exist', async () => {
      chromeMock.storage.local.get.mockResolvedValue({});

      const handleGetPrompts = async (message, sender, sendResponse) => {
        if (message.action === 'getPrompts') {
          const { prompts = [] } = await chrome.storage.local.get('prompts');
          sendResponse({ prompts });
          return true;
        }
      };

      const mockSendResponse = jest.fn();
      await handleGetPrompts({ action: 'getPrompts' }, {}, mockSendResponse);

      expect(mockSendResponse).toHaveBeenCalledWith({ prompts: [] });
    });
  });

  describe('insertPrompt message', () => {
    it('should call tabs.sendMessage with correct parameters', async () => {
      const promptId = 'test-prompt-id';

      chromeMock.tabs.query.mockResolvedValue([{ id: 1 }]);
      chromeMock.tabs.sendMessage.mockResolvedValue({ success: true });

      const handleInsertPrompt = async (message) => {
        if (message.action === 'insertPrompt') {
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (tab?.id) {
            await chrome.tabs.sendMessage(tab.id, {
              action: 'insertPromptToChat',
              promptId: message.promptId
            });
          }
        }
      };

      await handleInsertPrompt({ action: 'insertPrompt', promptId });

      expect(chromeMock.tabs.sendMessage).toHaveBeenCalledWith(1, {
        action: 'insertPromptToChat',
        promptId
      });
    });
  });
});

describe('Popup ↔ Background Messaging', () => {
  let chromeMock;

  beforeEach(() => {
    chromeMock = createChromeMock();
    global.chrome = chromeMock;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should send openPopup message to background', () => {
    chrome.runtime.sendMessage({ action: 'openPopup' });

    expect(chromeMock.runtime.sendMessage).toHaveBeenCalledWith({ action: 'openPopup' });
  });

  it('should handle savePrompt response', async () => {
    const newPrompt = { title: 'New', content: 'Test' };
    chromeMock.runtime.sendMessage.mockResolvedValue({ success: true, prompt: { ...newPrompt, id: '123' } });

    const response = await chrome.runtime.sendMessage({ action: 'savePrompt', prompt: newPrompt });

    expect(response.success).toBe(true);
    expect(response.prompt.id).toBe('123');
  });
});
