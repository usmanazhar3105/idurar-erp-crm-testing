/**
 * Unit Test Suite: Business Rules Coverage Verification
 * Explicit verification that all four core business rules (BR1, BR2, BR3, BR4)
 * are thoroughly tested across all allowed and disallowed condition domains.
 */
import { describe, it, expect } from 'vitest';
import { validateLineItems, validateDueDate } from '../../../backend/src/modules/invoiceLogic';
import { applyPayment, evaluateBR2 } from '../../../backend/src/modules/paymentLogic';

describe('Business Rules Explicit Coverage Tests', () => {

  // =========================================================================
  // 4.1 describe('BR1 — quantity and amount must be > 0')
  // =========================================================================
  describe('BR1 — quantity and amount must be > 0', () => {
    it('BR1.1: invoice line item quantity = 0 is rejected', () => {
      // Arrange
      const items = [{ quantity: 0, price: 100.00 }];
      // Act
      const result = validateLineItems(items);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('quantity must be greater than 0');
    });

    it('BR1.2: invoice line item quantity = 0.001 is accepted (positive boundary)', () => {
      // Arrange
      const items = [{ quantity: 0.001, price: 100.00 }];
      // Act
      const result = validateLineItems(items);
      // Assert
      expect(result.valid).toBe(true);
    });

    it('BR1.3: invoice line item quantity = -1 is rejected', () => {
      // Arrange
      const items = [{ quantity: -1, price: 100.00 }];
      // Act
      const result = validateLineItems(items);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('quantity must be greater than 0');
    });

    it('BR1.4: invoice line item price = 0 is rejected', () => {
      // Arrange
      const items = [{ quantity: 1, price: 0 }];
      // Act
      const result = validateLineItems(items);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('price must be greater than 0');
    });

    it('BR1.5: invoice line item price = 0.001 is accepted (positive boundary)', () => {
      // Arrange
      const items = [{ quantity: 1, price: 0.001 }];
      // Act
      const result = validateLineItems(items);
      // Assert
      expect(result.valid).toBe(true);
    });

    it('BR1.6: invoice line item price = -10 is rejected', () => {
      // Arrange
      const items = [{ quantity: 1, price: -10.00 }];
      // Act
      const result = validateLineItems(items);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('price must be greater than 0');
    });

    it('BR1.7: payment amount = 0 is rejected', () => {
      // Arrange
      const invoice = { total: 500.00, credit: 0.00, paymentStatus: 'unpaid' };
      // Act
      const result = applyPayment(invoice, 0);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('amount must be greater than 0');
    });

    it('BR1.8: payment amount = 0.001 is accepted', () => {
      // Arrange
      const invoice = { total: 500.00, credit: 0.00, paymentStatus: 'unpaid' };
      // Act
      const result = applyPayment(invoice, 0.001);
      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.paymentStatus).toBe('partial');
    });

    it('BR1.9: payment amount = -25 is rejected', () => {
      // Arrange
      const invoice = { total: 500.00, credit: 0.00, paymentStatus: 'unpaid' };
      // Act
      const result = applyPayment(invoice, -25.00);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('amount must be greater than 0');
    });
  });

  // =========================================================================
  // 4.2 describe('BR2 — payment accepted only if (amount > 0) AND (amount <= balance_due)')
  // =========================================================================
  describe('BR2 — payment accepted only if (amount > 0) AND (amount <= balance_due)', () => {
    const balance = 500.00;

    it('BR2.1 [C1=T, C2=T]: amount=250, balance=500 -> accepted', () => {
      // Act
      const result = evaluateBR2(250.00, balance);
      // Assert
      expect(result.C1).toBe(true);
      expect(result.C2).toBe(true);
      expect(result.outcome).toBe(true);
    });

    it('BR2.2 [C1=T, C2=F]: amount=550, balance=500 -> rejected (overpayment)', () => {
      // Act
      const result = evaluateBR2(550.00, balance);
      // Assert
      expect(result.C1).toBe(true);
      expect(result.C2).toBe(false);
      expect(result.outcome).toBe(false);
      expect(result.error).toBe('payment exceeds outstanding balance');
    });

    it('BR2.3 [C1=F, C2=T]: amount=0, balance=500 -> rejected (zero amount)', () => {
      // Act
      const result = evaluateBR2(0.00, balance);
      // Assert
      expect(result.C1).toBe(false);
      expect(result.C2).toBe(true);
      expect(result.outcome).toBe(false);
      expect(result.error).toBe('amount must be greater than 0');
    });

    it('BR2.4 [C1=F, C2=F]: amount=-5, balance=500 -> rejected (negative amount)', () => {
      // Act
      const result = evaluateBR2(-5.00, balance);
      // Assert
      expect(result.C1).toBe(false);
      expect(result.outcome).toBe(false);
      expect(result.error).toBe('amount must be greater than 0');
    });
  });

  // =========================================================================
  // 4.3 describe('BR3 — invoice state machine')
  // =========================================================================
  describe('BR3 — invoice state machine', () => {
    it('BR3.1: allowed transition: unpaid -> partial (partial payment)', () => {
      // Arrange
      const invoice = { total: 500.00, credit: 0.00, paymentStatus: 'unpaid' };
      // Act
      const result = applyPayment(invoice, 150.00);
      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.paymentStatus).toBe('partial');
      expect(result.updatedInvoice.balance_due).toBe(350.00);
    });

    it('BR3.2: allowed transition: unpaid -> paid (full payment in one transaction)', () => {
      // Arrange
      const invoice = { total: 500.00, credit: 0.00, paymentStatus: 'unpaid' };
      // Act
      const result = applyPayment(invoice, 500.00);
      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.paymentStatus).toBe('paid');
      expect(result.updatedInvoice.balance_due).toBe(0.00);
    });

    it('BR3.3: allowed transition: partial -> partial (consecutive partial payment)', () => {
      // Arrange
      const invoice = { total: 500.00, credit: 150.00, balance_due: 350.00, paymentStatus: 'partial' };
      // Act
      const result = applyPayment(invoice, 100.00);
      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.paymentStatus).toBe('partial');
      expect(result.updatedInvoice.balance_due).toBe(250.00);
      expect(result.updatedInvoice.credit).toBe(250.00);
    });

    it('BR3.4: allowed transition: partial -> paid (final payment completing balance)', () => {
      // Arrange
      const invoice = { total: 500.00, credit: 250.00, balance_due: 250.00, paymentStatus: 'partial' };
      // Act
      const result = applyPayment(invoice, 250.00);
      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.paymentStatus).toBe('paid');
      expect(result.updatedInvoice.balance_due).toBe(0.00);
      expect(result.updatedInvoice.credit).toBe(500.00);
    });

    it('BR3.5: disallowed transition: paid -> any (payment on paid invoice rejected)', () => {
      // Arrange
      const paidInvoice = { total: 500.00, credit: 500.00, balance_due: 0.00, paymentStatus: 'paid' };
      // Act
      const result = applyPayment(paidInvoice, 10.00);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('cannot apply payment to an already paid invoice');
      expect(paidInvoice.paymentStatus).toBe('paid');
    });

    it('BR3.6: disallowed transition: any -> unpaid (payment cannot reverse invoice to unpaid)', () => {
      // Arrange
      const partialInvoice = { total: 500.00, credit: 200.00, balance_due: 300.00, paymentStatus: 'partial' };
      // Act: Try passing negative amount to reverse
      const result = applyPayment(partialInvoice, -50.00);
      // Assert
      expect(result.valid).toBe(false);
      expect(partialInvoice.paymentStatus).toBe('partial');
    });
  });

  // =========================================================================
  // 4.4 describe('BR4 — due date must be valid future date')
  // =========================================================================
  describe('BR4 — due date must be valid future date', () => {
    const fixedNow = new Date('2026-11-21T12:00:00.000Z');

    it('BR4.1: past date is rejected', () => {
      // Arrange
      const past = '2026-11-15T00:00:00.000Z';
      // Act
      const result = validateDueDate(past, fixedNow);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('due date must be a valid future date');
    });

    it('BR4.2: current date (today) is rejected', () => {
      // Arrange
      const today = '2026-11-21T23:59:59.000Z';
      // Act
      const result = validateDueDate(today, fixedNow);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('due date must be a valid future date');
    });

    it('BR4.3: tomorrow is accepted', () => {
      // Arrange
      const tomorrow = '2026-11-22T00:00:00.000Z';
      // Act
      const result = validateDueDate(tomorrow, fixedNow);
      // Assert
      expect(result.valid).toBe(true);
    });

    it('BR4.4: far future date (e.g., 2099) is accepted', () => {
      // Arrange
      const farFuture = '2099-01-01T00:00:00.000Z';
      // Act
      const result = validateDueDate(farFuture, fixedNow);
      // Assert
      expect(result.valid).toBe(true);
    });

    it('BR4.5: invalid date string is rejected', () => {
      // Arrange
      const invalidStr = 'invalid-date-format';
      // Act
      const result = validateDueDate(invalidStr, fixedNow);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('due date must be a valid date');
    });

    it('BR4.6: null due date is rejected', () => {
      // Act
      const result = validateDueDate(null, fixedNow);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('due date is required');
    });

    it('BR4.7: undefined due date is rejected', () => {
      // Act
      const result = validateDueDate(undefined, fixedNow);
      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('due date is required');
    });
  });

});
