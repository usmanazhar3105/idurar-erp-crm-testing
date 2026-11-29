import { Page, Locator } from '@playwright/test';

/**
 * Page Object Model for IDURAR Payment Management
 * Handles payment modal dialogs and ledger interaction
 */
export class PaymentPage {
  readonly page: Page;
  readonly addPaymentButton: Locator;
  readonly amountInput: Locator;
  readonly paymentModeSelect: Locator;
  readonly dateInput: Locator;
  readonly refInput: Locator;
  readonly recordSubmitButton: Locator;
  readonly balanceDueDisplay: Locator;
  readonly statusBadge: Locator;
  readonly errorMessageContainer: Locator;

  constructor(page: Page) {
    this.page = page;
    this.addPaymentButton = page.locator('button:has-text("Add Payment"), button:has-text("Record Payment"), [data-testid="add-payment-btn"]').first();
    this.amountInput = page.locator('input[name="amount"], [data-testid="payment-amount"]').first();
    this.paymentModeSelect = page.locator('.ant-select, select[name="paymentMode"], [data-testid="payment-mode-select"]').first();
    this.dateInput = page.locator('input[name="date"], .ant-picker-input input').first();
    this.refInput = page.locator('input[name="ref"], input[placeholder*="Reference"]').first();
    this.recordSubmitButton = page.locator('button[type="submit"], .ant-modal-footer button:has-text("Record"), button:has-text("Save Payment")').first();
    this.balanceDueDisplay = page.locator('.balance-due, [data-testid="balance-due"], .money-due').first();
    this.statusBadge = page.locator('.ant-tag, [data-testid="invoice-status"], .status-tag').first();
    this.errorMessageContainer = page.locator('.ant-form-item-explain-error, .ant-message-error, .ant-alert-error, [role="alert"]').first();
  }

  async clickAddPayment(): Promise<void> {
    await this.addPaymentButton.click();
    await this.amountInput.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
  }

  async fillAmount(amount: number): Promise<void> {
    await this.amountInput.fill(String(amount));
  }

  async selectPaymentMode(mode: string): Promise<void> {
    if (await this.paymentModeSelect.isVisible()) {
      await this.paymentModeSelect.click();
      const option = this.page.locator(`.ant-select-item-option-content:has-text("${mode}"), option:has-text("${mode}")`).first();
      if (await option.isVisible({ timeout: 2000 }).catch(() => false)) {
        await option.click();
      }
    }
  }

  async fillDate(date: string): Promise<void> {
    await this.dateInput.fill(date);
    await this.page.keyboard.press('Enter');
  }

  async fillRef(ref: string): Promise<void> {
    await this.refInput.fill(ref);
  }

  async clickRecord(): Promise<void> {
    await this.recordSubmitButton.click();
  }

  async getBalanceDue(): Promise<string> {
    if (await this.balanceDueDisplay.isVisible({ timeout: 4000 }).catch(() => false)) {
      return (await this.balanceDueDisplay.textContent())?.trim() || '';
    }
    // Search for remaining balance text node
    const match = this.page.locator('text=/Balance:?\\s*\\$[0-9\\.,]+/i').first();
    if (await match.isVisible({ timeout: 2000 }).catch(() => false)) {
      return (await match.textContent())?.trim() || '';
    }
    return '';
  }

  async getStatusBadge(): Promise<string> {
    await this.statusBadge.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    return (await this.statusBadge.textContent())?.trim().toLowerCase() || '';
  }

  async getErrorMessage(): Promise<string> {
    if (await this.errorMessageContainer.isVisible({ timeout: 5000 }).catch(() => false)) {
      return (await this.errorMessageContainer.textContent())?.trim() || '';
    }
    return '';
  }

  async isAddPaymentDisabled(): Promise<boolean> {
    if (!(await this.addPaymentButton.isVisible({ timeout: 2000 }).catch(() => false))) {
      return true; // Button is completely hidden
    }
    return (await this.addPaymentButton.isDisabled());
  }
}

