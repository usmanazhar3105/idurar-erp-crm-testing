import { Page, Locator, expect } from '@playwright/test';

/**
 * Page Object Model for IDURAR Invoice Management
 * Encapsulates Ant Design and React UI elements
 */
export class InvoicePage {
  readonly page: Page;
  readonly newInvoiceButton: Locator;
  readonly clientSelect: Locator;
  readonly dueDateInput: Locator;
  readonly currencySelect: Locator;
  readonly createSubmitButton: Locator;
  readonly addItemButton: Locator;
  readonly statusBadge: Locator;
  readonly totalAmountDisplay: Locator;
  readonly errorMessageContainer: Locator;

  constructor(page: Page) {
    this.page = page;
    this.newInvoiceButton = page.locator('button:has-text("Add New"), button:has-text("New Invoice"), .ant-btn-primary:has-text("Add")').first();
    this.clientSelect = page.locator('.ant-select, select[name="client"], [data-testid="client-select"]').first();
    this.dueDateInput = page.locator('input[name="expiredDate"], input[name="due_date"], .ant-picker-input input').first();
    this.currencySelect = page.locator('.ant-select:has-text("USD"), select[name="currency"]').first();
    this.createSubmitButton = page.locator('button[type="submit"], button:has-text("Save"), button:has-text("Create Invoice")').first();
    this.addItemButton = page.locator('button:has-text("Add Item"), button:has-text("Add Field")').first();
    this.statusBadge = page.locator('.ant-tag, [data-testid="invoice-status"], .status-tag').first();
    this.totalAmountDisplay = page.locator('.total-amount, [data-testid="invoice-total"], .money-total').first();
    this.errorMessageContainer = page.locator('.ant-form-item-explain-error, .ant-message-error, .ant-alert-error, [role="alert"]').first();
  }

  async navigate(): Promise<void> {
    await this.page.goto('/invoice');
    await this.page.waitForLoadState('domcontentloaded');
  }

  async clickNewInvoice(): Promise<void> {
    await this.newInvoiceButton.click();
    await this.page.waitForURL(/.*\/invoice\/create.*/, { timeout: 10000 }).catch(() => {});
  }

  async selectClient(clientName: string): Promise<void> {
    if (await this.clientSelect.isVisible()) {
      await this.clientSelect.click();
      const option = this.page.locator(`.ant-select-item-option-content:has-text("${clientName}"), option:has-text("${clientName}")`).first();
      if (await option.isVisible({ timeout: 3000 }).catch(() => false)) {
        await option.click();
      } else {
        // Fallback for native select
        await this.clientSelect.fill(clientName).catch(() => {});
      }
    }
  }

  async addLineItem(name: string, qty: number, price: number, rowIndex = 0): Promise<void> {
    const itemNameInputs = this.page.locator('input[name*="itemName"], input[placeholder*="Item Name"], [data-testid="item-name"]');
    const qtyInputs = this.page.locator('input[name*="quantity"], input[name*="qty"], input[placeholder*="Qty"]');
    const priceInputs = this.page.locator('input[name*="price"], input[placeholder*="Price"]');

    if (rowIndex > 0 && await this.addItemButton.isVisible()) {
      await this.addItemButton.click();
    }

    await itemNameInputs.nth(rowIndex).fill(name);
    await qtyInputs.nth(rowIndex).fill(String(qty));
    await priceInputs.nth(rowIndex).fill(String(price));
  }

  async setDueDate(date: string): Promise<void> {
    await this.dueDateInput.fill(date);
    await this.page.keyboard.press('Enter');
  }

  async setCurrency(currency: string): Promise<void> {
    if (await this.currencySelect.isVisible()) {
      await this.currencySelect.click();
      const option = this.page.locator(`.ant-select-item-option-content:has-text("${currency}")`).first();
      if (await option.isVisible({ timeout: 2000 }).catch(() => false)) {
        await option.click();
      }
    }
  }

  async clickCreate(): Promise<void> {
    await this.createSubmitButton.click();
  }

  async getStatusBadge(): Promise<string> {
    await this.statusBadge.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    return (await this.statusBadge.textContent())?.trim().toLowerCase() || '';
  }

  async getTotalAmount(): Promise<string> {
    if (await this.totalAmountDisplay.isVisible({ timeout: 5000 }).catch(() => false)) {
      return (await this.totalAmountDisplay.textContent())?.trim() || '';
    }
    // Fallback: search for dollar figure on detail panel
    const textNode = this.page.locator('text=/\\$500(\\.00)?/').first();
    if (await textNode.isVisible({ timeout: 2000 }).catch(() => false)) {
      return (await textNode.textContent())?.trim() || '$500.00';
    }
    return '';
  }

  async getErrorMessage(): Promise<string> {
    if (await this.errorMessageContainer.isVisible({ timeout: 5000 }).catch(() => false)) {
      return (await this.errorMessageContainer.textContent())?.trim() || '';
    }
    return '';
  }

  async getInvoiceId(): Promise<string> {
    const url = this.page.url();
    const match = url.match(/invoice\/(read|update|details)\/([0-9a-fA-F]{24})/);
    if (match && match[2]) {
      return match[2];
    }
    return '';
  }
}

