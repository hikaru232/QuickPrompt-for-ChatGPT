/**
 * Jest Setup File
 * Mocks Chrome Extension APIs for testing
 */

// Mock Chrome Storage API
const mockStorage = {
  local: {
    data: {},
    get: jest.fn((keys) => {
      return new Promise((resolve) => {
        if (typeof keys === 'string') {
          resolve({ [keys]: mockStorage.local.data[keys] });
        } else if (Array.isArray(keys)) {
          const result = {};
          keys.forEach(key => {
            result[key] = mockStorage.local.data[key];
          });
          resolve(result);
        } else {
          resolve(mockStorage.local.data);
        }
      });
    }),
    set: jest.fn((items) => {
      return new Promise((resolve) => {
        Object.assign(mockStorage.local.data, items);
        resolve();
      });
    }),
    remove: jest.fn((keys) => {
      return new Promise((resolve) => {
        if (typeof keys === 'string') {
          delete mockStorage.local.data[keys];
        } else if (Array.isArray(keys)) {
          keys.forEach(key => delete mockStorage.local.data[key]);
        }
        resolve();
      });
    }),
    clear: jest.fn(() => {
      return new Promise((resolve) => {
        mockStorage.local.data = {};
        resolve();
      });
    })
  },
  sync: {
    data: {},
    get: jest.fn((keys) => {
      return new Promise((resolve) => {
        if (typeof keys === 'string') {
          resolve({ [keys]: mockStorage.sync.data[keys] });
        } else if (Array.isArray(keys)) {
          const result = {};
          keys.forEach(key => {
            result[key] = mockStorage.sync.data[key];
          });
          resolve(result);
        } else {
          resolve(mockStorage.sync.data);
        }
      });
    }),
    set: jest.fn((items) => {
      return new Promise((resolve) => {
        Object.assign(mockStorage.sync.data, items);
        resolve();
      });
    })
  }
};

// Mock crypto.randomUUID
if (typeof crypto === 'undefined') {
  global.crypto = {};
}
global.crypto.randomUUID = jest.fn(() => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
});

// Mock Chrome API
global.chrome = {
  storage: mockStorage,
  runtime: {
    sendMessage: jest.fn(),
    onMessage: {
      addListener: jest.fn()
    },
    getURL: jest.fn((path) => `chrome-extension://mock-id/${path}`)
  },
  i18n: {
    getMessage: jest.fn((key) => key),
    getUILanguage: jest.fn(() => 'en')
  },
  tabs: {
    query: jest.fn(),
    sendMessage: jest.fn()
  }
};

// Helper to reset storage between tests
global.resetMockStorage = () => {
  mockStorage.local.data = {};
  mockStorage.sync.data = {};
  mockStorage.local.get.mockClear();
  mockStorage.local.set.mockClear();
  mockStorage.local.remove.mockClear();
  mockStorage.sync.get.mockClear();
  mockStorage.sync.set.mockClear();
};

// Reset before each test
beforeEach(() => {
  global.resetMockStorage();
  jest.clearAllMocks();
});
