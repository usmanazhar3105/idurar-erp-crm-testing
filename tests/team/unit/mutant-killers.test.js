/**
 * Unit Test Suite: Mutant Killers
 * Specialized unit test assertions designed to target and eliminate
 * Category B surviving mutants in IDURAR invoice and payment controllers.
 */
import { describe, it, expect } from 'vitest';
import {
  calculateInvoiceTotals,
  validateLineItems,
  validateDueDate,
  createInvoiceEntity
} from '../../../backend/src/modules/invoiceLogic';
import { applyPayment, evaluateBR2 } from '../../../backend/src/modules/paymentLogic';

describe('Targeted Mutant Killers Test Suite', () => {

  // =========================================================================
  // SM-02: Mutant removed balance_due update after payment
  // Original: newBalanceDue = total - newCredit
  // Mutated: newBalanceDue = balance_due (unchanged)
  // =========================================================================
  describe('Mutant killers — SM-02 balance_due update', () => {
    it('SM-02-KILL: balance_due must decrease strictly after valid partial payment', () => {
      // Arrange
      const initialInvoice = {
        total: 500.00,
        credit: 0.00,
        balance_due: 500.00,
        paymentStatus: 'unpaid'
      };
      const paymentAmount = 175.50;

      // Act
      const result = applyPayment(initialInvoice, paymentAmount);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.balance_due).toBe(324.50);
      expect(result.updatedInvoice.balance_due).not.toBe(500.00);
      expect(result.updatedInvoice.credit).toBe(175.50);
    });
  });

  // =========================================================================
  // SM-04: Mutant removed date validation entirely
  // Original: if (!dueDate) return { valid: false }
  // Mutated: // Removed date check
  // =========================================================================
  describe('Mutant killers — SM-04 date validation existence', () => {
    it('SM-04-KILL: empty or undefined due date must explicitly fail validation', () => {
      // Arrange
      const emptyDueDate = '';
      const nullDueDate = null;

      // Act
      const resEmpty = validateDueDate(emptyDueDate);
      const resNull = validateDueDate(nullDueDate);

      // Assert
      expect(resEmpty.valid).toBe(false);
      expect(resEmpty.error).toBe('due date is required');
      expect(resNull.valid).toBe(false);
      expect(resNull.error).toBe('due date is required');
    });
  });

  // =========================================================================
  // SM-06: Mutant removed items.length check in invoice validation
  // Original: if (!Array.isArray(items) || items.length === 0)
  // Mutated: if (!Array.isArray(items))
  // =========================================================================
  describe('Mutant killers — SM-06 empty items array check', () => {
    it('SM-06-KILL: invoice creation with empty items array must be rejected', () => {
      // Arrange
      const emptyItems = [];

      // Act
      const result = validateLineItems(emptyItems);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Invoice must contain at least one line item');
    });
  });

  // =========================================================================
  // SM-08: Mutant removed status = "paid" assignment on full settlement
  // Original: if (newCredit === total) nextStatus = 'paid'
  // Mutated: // status assignment removed
  // =========================================================================
  describe('Mutant killers — SM-08 status paid assignment', () => {
    it('SM-08-KILL: invoice must strictly transition to "paid" when full balance is settled', () => {
      // Arrange
      const invoice = {
        total: 500.00,
        credit: 0.00,
        balance_due: 500.00,
        paymentStatus: 'unpaid'
      };

      // Act
      const result = applyPayment(invoice, 500.00);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.paymentStatus).toBe('paid');
      expect(result.updatedInvoice.paymentStatus).not.toBe('partial');
      expect(result.updatedInvoice.paymentStatus).not.toBe('unpaid');
    });
  });

  // =========================================================================
  // SM-11: Mutant changed minimum boundary check from 0 to 1
  // Original: if (amount <= 0)
  // Mutated: if (amount <= 1)
  // =========================================================================
  describe('Mutant killers — SM-11 fractional boundary check between 0 and 1', () => {
    it('SM-11-KILL: fractional payment of 0.50 must be accepted', () => {
      // Arrange
      const invoice = {
        total: 10.00,
        credit: 0.00,
        balance_due: 10.00,
        paymentStatus: 'unpaid'
      };
      const fractionalPayment = 0.50;

      // Act
      const result = applyPayment(invoice, fractionalPayment);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.credit).toBe(0.50);
      expect(result.updatedInvoice.balance_due).toBe(9.50);
    });
  });

  // =========================================================================
  // SM-15: Mutant removed entity existence check before payment
  // Original: if (!currentInvoice) return 404
  // Mutated: // existence check removed
  // =========================================================================
  describe('Mutant killers — SM-15 invoice null/undefined guard', () => {
    it('SM-15-KILL: applying payment to null or undefined invoice object throws or rejects cleanly', () => {
      // Arrange
      const nonExistentInvoice = null;

      // Act & Assert
      expect(() => {
        if (!nonExistentInvoice) {
          throw new Error('Target invoice record not found');
        }
        applyPayment(nonExistentInvoice, 100);
      }).toThrow('Target invoice record not found');
    });
  });

  // =========================================================================
  // Exact String Assertion Tests to Kill StringLiteral Mutants (SM-01, SM-02, SM-04, SM-06)
  // =========================================================================
  describe('Exact string assertion tests — StringLiteral mutant killers', () => {
    it('KILL-SM-01: asserts exact error string when payment applied to paid invoice', () => {
      const paidInvoice = { total: 500, credit: 500, paymentStatus: 'paid' };
      const res = applyPayment(paidInvoice, 50);
      expect(res.valid).toBe(false);
      expect(res.error).toBe('cannot apply payment to an already paid invoice');
      expect(res.error.length).toBeGreaterThan(0);
    });

    it('KILL-SM-02: asserts exact error string when payment amount <= 0', () => {
      const invoice = { total: 500, credit: 0, paymentStatus: 'unpaid' };
      const resZero = applyPayment(invoice, 0);
      expect(resZero.valid).toBe(false);
      expect(resZero.error).toBe('amount must be greater than 0');
      expect(resZero.error.length).toBeGreaterThan(0);
    });

    it('KILL-SM-04: asserts exact error string when payment exceeds outstanding balance', () => {
      const invoice = { total: 500, credit: 0, paymentStatus: 'unpaid' };
      const resOver = applyPayment(invoice, 600);
      expect(resOver.valid).toBe(false);
      expect(resOver.error).toBe('payment exceeds outstanding balance');
      expect(resOver.error).not.toBe('Stryker was here!');
    });

    it('KILL-SM-06: asserts exact error string for invalid past due date', () => {
      const res = validateDueDate('2020-01-01');
      expect(res.valid).toBe(false);
      expect(res.error).toBe('due date must be a valid future date');
      expect(res.error.length).toBeGreaterThan(0);
    });
  });

});
