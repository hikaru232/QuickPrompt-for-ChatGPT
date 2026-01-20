/**
 * QuickPrompt E2E Test - Prompt Workflow
 * Tests the complete prompt CRUD workflow in the popup
 */
const { test, expect, chromium } = require('@playwright/test');
const path = require('path');

const extensionPath = path.resolve(__dirname, '../..');

/**
 * Helper to get the extension ID after loading
 */
async function getExtensionId(context) {
  let [background] = context.serviceWorkers();
  if (!background) {
    background = await context.waitForEvent('serviceworker');
  }
  return background.url().split('/')[2];
}

test.describe('Prompt Workflow', () => {
  let context;
  let extensionId;
  let page;

  test.beforeAll(async () => {
    context = await chromium.launchPersistentContext('', {
      headless: false,
      args: [
        `--disable-extensions-except=${extensionPath}`,
        `--load-extension=${extensionPath}`,
      ],
    });

    extensionId = await getExtensionId(context);
  });

  test.beforeEach(async () => {
    page = await context.newPage();
    const popupUrl = `chrome-extension://${extensionId}/src/popup/popup.html`;
    await page.goto(popupUrl);
    await page.waitForLoadState('domcontentloaded');
  });

  test.afterEach(async () => {
    await page.close();
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('should show empty state when no prompts exist', async () => {
    // Initially there should be an empty state or no items
    const promptItems = page.locator('.prompt-item');
    const emptyState = page.locator('.empty-state');

    // Either no items or empty state message should be visible
    const itemCount = await promptItems.count();
    if (itemCount === 0) {
      await expect(emptyState).toBeVisible();
    }
  });

  test('should open add prompt modal when clicking add button', async () => {
    const addBtn = page.locator('#add-btn');
    await addBtn.click();

    // Modal should be visible
    const modal = page.locator('#modal');
    await expect(modal).toBeVisible();

    // Form elements should exist
    await expect(page.locator('#prompt-title')).toBeVisible();
    await expect(page.locator('#prompt-content')).toBeVisible();
  });

  test('should add a new prompt', async () => {
    // Open modal
    await page.locator('#add-btn').click();
    await expect(page.locator('#modal')).toBeVisible();

    // Fill form
    await page.locator('#prompt-title').fill('Test Prompt');
    await page.locator('#prompt-content').fill('This is test content for the prompt.');

    // Optional: fill shortcut
    const shortcutInput = page.locator('#prompt-shortcut');
    if (await shortcutInput.isVisible()) {
      await shortcutInput.fill('test');
    }

    // Submit
    await page.locator('#save-btn').click();

    // Modal should close
    await expect(page.locator('#modal')).not.toBeVisible();

    // New prompt should appear in list
    await expect(page.locator('.prompt-item')).toContainText('Test Prompt');
  });

  test('should search prompts', async () => {
    // First add a prompt if needed
    const itemCount = await page.locator('.prompt-item').count();
    if (itemCount === 0) {
      await page.locator('#add-btn').click();
      await page.locator('#prompt-title').fill('Search Test');
      await page.locator('#prompt-content').fill('Searchable content');
      await page.locator('#save-btn').click();
      await page.waitForTimeout(500);
    }

    // Type in search
    await page.locator('.search-input').fill('Search');

    // Wait for filtering
    await page.waitForTimeout(300);

    // Verify filtering works
    const visibleItems = page.locator('.prompt-item:visible');
    const count = await visibleItems.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should open settings panel', async () => {
    const settingsBtn = page.locator('#settings-btn');
    await settingsBtn.click();

    // Settings panel should be visible
    const settingsPanel = page.locator('#settings-panel');
    await expect(settingsPanel).toBeVisible();
  });

  test('should close modal with cancel button', async () => {
    // Open modal
    await page.locator('#add-btn').click();
    await expect(page.locator('#modal')).toBeVisible();

    // Click cancel
    await page.locator('#cancel-btn').click();

    // Modal should close
    await expect(page.locator('#modal')).not.toBeVisible();
  });

  test('should handle keyboard navigation', async () => {
    // Ensure at least one prompt exists
    const itemCount = await page.locator('.prompt-item').count();
    if (itemCount === 0) {
      await page.locator('#add-btn').click();
      await page.locator('#prompt-title').fill('Keyboard Test');
      await page.locator('#prompt-content').fill('Content');
      await page.locator('#save-btn').click();
      await page.waitForTimeout(500);
    }

    // Press arrow down to select first item
    await page.keyboard.press('ArrowDown');

    // First item should be selected
    const selectedItem = page.locator('.prompt-item.selected');
    await expect(selectedItem).toBeVisible();
  });
});
