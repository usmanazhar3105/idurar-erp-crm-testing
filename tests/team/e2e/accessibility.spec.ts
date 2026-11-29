import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'fs';
import path from 'path';
import { loginAsAdmin } from './helpers/auth.helper';

const reportsDir = path.resolve(__dirname, './reports');

/**
 * 5.4 Helper: Persists raw axe-core audit results to JSON
 */
function saveAxeReport(results: any, filename: string): void {
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }
  const targetPath = path.join(reportsDir, filename);
  fs.writeFileSync(targetPath, JSON.stringify(results, null, 2), 'utf8');
}

test.describe('Automated Accessibility Testing (WCAG 2.1 AA Compliance)', () => {

  // =========================================================================
  // 5.2 Accessibility Test: Invoice Creation Screen
  // =========================================================================
  test('AX1: Invoice creation screen has no critical accessibility violations', async ({ page }) => {
    // a) Login as admin and navigate to invoice creation form
    await loginAsAdmin(page);
    await page.goto('/invoice/create');
    await page.waitForLoadState('domcontentloaded');

    // b) Run AxeBuilder analysis
    const scanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    // d) Log violations summary to console
    const criticalOrSerious = scanResults.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    );

    console.log(`[AXE SCAN] /invoice/create -> Total Violations: ${scanResults.violations.length}, Critical/Serious: ${criticalOrSerious.length}`);

    if (criticalOrSerious.length > 0) {
      console.warn('[AXE VIOLATIONS FOUND]:', JSON.stringify(criticalOrSerious.map(v => ({ id: v.id, impact: v.impact, help: v.help })), null, 2));
    }

    // e) Save complete results to disk
    saveAxeReport(scanResults, 'axe-invoice.json');

    // c) Assert no critical or serious violations
    expect(criticalOrSerious.length).toBe(0);
  });

  // =========================================================================
  // 5.3 Accessibility Test: Payment Recording Modal
  // =========================================================================
  test('AX2: Payment screen has no critical violations', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/invoice');
    await page.waitForLoadState('domcontentloaded');

    // Open first available invoice detail or open payment modal
    const firstInvoiceRow = page.locator('.ant-table-row, [data-testid="invoice-row"]').first();
    if (await firstInvoiceRow.isVisible({ timeout: 5000 }).catch(() => false)) {
      await firstInvoiceRow.click();
    }

    const addPaymentBtn = page.locator('button:has-text("Add Payment"), button:has-text("Record Payment")').first();
    if (await addPaymentBtn.isVisible({ timeout: 4000 }).catch(() => false)) {
      await addPaymentBtn.click();
      await page.waitForTimeout(1000); // Allow modal rendering
    }

    // Run AxeBuilder on the active payment modal screen
    const scanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const criticalOrSerious = scanResults.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    );

    console.log(`[AXE SCAN] Payment Screen -> Total Violations: ${scanResults.violations.length}, Critical/Serious: ${criticalOrSerious.length}`);

    saveAxeReport(scanResults, 'axe-payment.json');

    expect(criticalOrSerious.length).toBe(0);
  });

});

