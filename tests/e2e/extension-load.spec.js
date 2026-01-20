/**
 * QuickPrompt E2E Test - Extension Load
 * Verifies that the Chrome extension loads correctly
 */
const { test, expect, chromium } = require('@playwright/test');
const path = require('path');

const extensionPath = path.resolve(__dirname, '../..');

/**
 * Helper to get the extension ID after loading
 */
async function getExtensionId(context) {
  // Get the background page (service worker)
  let [background] = context.serviceWorkers();
  if (!background) {
    background = await context.waitForEvent('serviceworker');
  }

  const extensionId = background.url().split('/')[2];
  return extensionId;
}

test.describe('Extension Loading', () => {
  let context;
  let extensionId;

  test.beforeAll(async () => {
    // Launch browser with extension loaded
    context = await chromium.launchPersistentContext('', {
      headless: false,
      args: [
        `--disable-extensions-except=${extensionPath}`,
        `--load-extension=${extensionPath}`,
      ],
    });

    extensionId = await getExtensionId(context);
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('extension should load successfully', async () => {
    expect(extensionId).toBeDefined();
    expect(extensionId.length).toBeGreaterThan(0);
  });

  test('popup page should be accessible', async () => {
    const popupUrl = `chrome-extension://${extensionId}/src/popup/popup.html`;
    const page = await context.newPage();

    await page.goto(popupUrl);

    // Verify the popup loads
    await expect(page).toHaveTitle(/QuickPrompt/i);

    // Verify key elements exist
    await expect(page.locator('.search-input')).toBeVisible();
    await expect(page.locator('#add-btn')).toBeVisible();

    await page.close();
  });

  test('popup should have correct structure', async () => {
    const popupUrl = `chrome-extension://${extensionId}/src/popup/popup.html`;
    const page = await context.newPage();

    await page.goto(popupUrl);

    // Check header elements
    await expect(page.locator('.header')).toBeVisible();

    // Check prompt list container
    await expect(page.locator('#prompt-list')).toBeVisible();

    // Check settings button
    await expect(page.locator('#settings-btn')).toBeVisible();

    await page.close();
  });
});
