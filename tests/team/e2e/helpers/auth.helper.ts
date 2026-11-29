import { Page, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const authDir = path.resolve(__dirname, '../.auth');

/**
 * Logs in as Sales Manager (Admin Role) via the React UI
 */
export async function loginAsAdmin(page: Page): Promise<void> {
  await page.goto('/login');
  await page.waitForLoadState('domcontentloaded');

  // Fill credentials into IDURAR login form
  const emailInput = page.locator('input[type="email"], input[name="email"], #email').first();
  const passwordInput = page.locator('input[type="password"], input[name="password"], #password').first();
  const submitButton = page.locator('button[type="submit"], button:has-text("Log in"), button:has-text("Sign In")').first();

  await emailInput.fill('admin@demo.com');
  await passwordInput.fill('admin123');
  await submitButton.click();

  // Assert successful redirection to dashboard
  await page.waitForURL(/(dashboard|\/$)/, { timeout: 15000 });
  await expect(page).toHaveURL(/(dashboard|\/$)/);
}

/**
 * Logs in as Viewer (Non-admin Role) via the React UI
 */
export async function loginAsViewer(page: Page): Promise<void> {
  await page.goto('/login');
  await page.waitForLoadState('domcontentloaded');

  const emailInput = page.locator('input[type="email"], input[name="email"], #email').first();
  const passwordInput = page.locator('input[type="password"], input[name="password"], #password').first();
  const submitButton = page.locator('button[type="submit"], button:has-text("Log in"), button:has-text("Sign In")').first();

  await emailInput.fill('viewer@test.com');
  await passwordInput.fill('viewer123');
  await submitButton.click();

  await page.waitForURL(/(dashboard|\/$)/, { timeout: 15000 });
  await expect(page).toHaveURL(/(dashboard|\/$)/);
}

/**
 * Reads persisted admin JWT token from disk
 */
export function getAdminToken(): string {
  const filePath = path.join(authDir, 'admin.json');
  if (fs.existsSync(filePath)) {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return data.token;
  }
  return '';
}

/**
 * Reads persisted viewer JWT token from disk
 */
export function getViewerToken(): string {
  const filePath = path.join(authDir, 'viewer.json');
  if (fs.existsSync(filePath)) {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return data.token;
  }
  return '';
}

/**
 * Retrieves seeded test client metadata
 */
export function getTestData(): { clientId: string; clientName: string } {
  const filePath = path.join(authDir, 'test-data.json');
  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }
  return { clientId: '64a1f2c3e4b5d6e7f8a9b0c1', clientName: 'E2E Test Client' };
}

