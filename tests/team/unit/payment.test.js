/**
 * Unit Test Suite: Payment Business Logic
 * Verification of FR5, FR6, FR7, BR1, BR2, BR3, and MC/DC Coverage
 * Test Cases: TC-U-34 through TC-U-54
 */
import { describe, it, expect, vi } from 'vitest';
import { applyPayment, evaluateBR2 } from '../../../backend/src/modules/paymentLogic';

describe('Payment Business Logic Unit Tests', () => {

  // =========================================================================
  // 3.1 describe('Payment amount validation — FR6 / BR1 / BR2')
  // =========================================================================
  describe('Payment amount validation — FR6 / BR1 / BR2', () => {
    const defaultInvoice = {
      _id: 'inv_pay_01',
      total: 500.00,
      credit: 0.00,
      balance_due: 500.00,
      paymentStatus: 'unpaid'
    };

    it('TC-U-34 [C1=F, C2=T]: amount=0, balance=500 -> rejected, "amount must be greater than 0"', () => {
      // Arrange
      const amount = 0;

      // Act
      const result = applyPayment(defaultInvoice, amount);
      const evalBr2 = evaluateBR2(amount, 500.00);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('amount must be greater than 0');
      expect(evalBr2.C1).toBe(false);
      expect(evalBr2.C2).toBe(true);
      expect(evalBr2.outcome).toBe(false);
    });

    it('TC-U-35 [C1=T, C2=F]: amount=600, balance=500 -> rejected, "payment exceeds outstanding balance"', () => {
      // Arrange
      const amount = 600.00;

      // Act
      const result = applyPayment(defaultInvoice, amount);
      const evalBr2 = evaluateBR2(amount, 500.00);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('payment exceeds outstanding balance');
      expect(evalBr2.C1).toBe(true);
      expect(evalBr2.C2).toBe(false);
      expect(evalBr2.outcome).toBe(false);
    });

    it('TC-U-35b: invoice without credit field falls back to paid_amount or 0', () => {
      // Arrange
      const invoiceNoCredit = {
        _id: 'inv_pay_no_credit',
        total: 500.00,
        paid_amount: 100.00,
        paymentStatus: 'partial'
      };

      // Act
      const result = applyPayment(invoiceNoCredit, 50.00);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.credit).toBe(150.00);
      expect(result.updatedInvoice.balance_due).toBe(350.00);

      // Branch check: neither credit nor paid_amount defined -> falls back to 0
      const invoiceBare = {
        _id: 'inv_pay_bare',
        total: 500.00,
        paymentStatus: 'unpaid'
      };
      const resultBare = applyPayment(invoiceBare, 50.00);
      expect(resultBare.valid).toBe(true);
      expect(resultBare.updatedInvoice.credit).toBe(50.00);
      expect(resultBare.updatedInvoice.balance_due).toBe(450.00);
    });

    it('TC-U-36 [C1=T, C2=T]: amount=300, balance=500 -> accepted, balance_due becomes 200', () => {
      // Arrange
      const amount = 300.00;

      // Act
      const result = applyPayment(defaultInvoice, amount);
      const evalBr2 = evaluateBR2(amount, 500.00);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.balance_due).toBe(200.00);
      expect(result.updatedInvoice.credit).toBe(300.00);
      expect(evalBr2.C1).toBe(true);
      expect(evalBr2.C2).toBe(true);
      expect(evalBr2.outcome).toBe(true);
    });

    it('TC-U-37 [C1=F, C2=F]: amount=-1, balance=500 -> rejected, "amount must be greater than 0"', () => {
      // Arrange
      const amount = -1.00;

      // Act
      const result = applyPayment(defaultInvoice, amount);
      const evalBr2 = evaluateBR2(amount, 500.00);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('amount must be greater than 0');
      expect(evalBr2.C1).toBe(false);
      expect(evalBr2.outcome).toBe(false);
    });

    // Boundary Value Analysis (BVA) test cases
    it('TC-U-38: amount=0.01, balance=500 -> accepted (just above zero)', () => {
      // Arrange
      const amount = 0.01;

      // Act
      const result = applyPayment(defaultInvoice, amount);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.balance_due).toBe(499.99);
      expect(result.updatedInvoice.credit).toBe(0.01);
      expect(result.updatedInvoice.paymentStatus).toBe('partial');
    });

    it('TC-U-39: amount=500, balance=500 -> accepted (exact balance)', () => {
      // Arrange
      const amount = 500.00;

      // Act
      const result = applyPayment(defaultInvoice, amount);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.balance_due).toBe(0.00);
      expect(result.updatedInvoice.credit).toBe(500.00);
      expect(result.updatedInvoice.paymentStatus).toBe('paid');
    });

    it('TC-U-40: amount=500.01, balance=500 -> rejected (just over balance)', () => {
      // Arrange
      const amount = 500.01;

      // Act
      const result = applyPayment(defaultInvoice, amount);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('payment exceeds outstanding balance');
    });

    it('TC-U-41: amount=499.99, balance=500 -> accepted (just under balance)', () => {
      // Arrange
      const amount = 499.99;

      // Act
      const result = applyPayment(defaultInvoice, amount);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.balance_due).toBe(0.01);
      expect(result.updatedInvoice.credit).toBe(499.99);
      expect(result.updatedInvoice.paymentStatus).toBe('partial');
    });
  });

  // =========================================================================
  // 3.2 describe('Payment balance deduction — FR5')
  // =========================================================================
  describe('Payment balance deduction — FR5', () => {
    it('TC-U-42: initial balance=500, payment=200 -> new balance=300', () => {
      // Arrange
      const invoice = { total: 500.00, credit: 0.00, paymentStatus: 'unpaid' };

      // Act
      const result = applyPayment(invoice, 200.00);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.balance_due).toBe(300.00);
      expect(result.updatedInvoice.credit).toBe(200.00);
    });

    it('TC-U-43: initial balance=500, payment=500 -> new balance=0', () => {
      // Arrange
      const invoice = { total: 500.00, credit: 0.00, paymentStatus: 'unpaid' };

      // Act
      const result = applyPayment(invoice, 500.00);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.balance_due).toBe(0.00);
      expect(result.updatedInvoice.credit).toBe(500.00);
      expect(result.updatedInvoice.paymentStatus).toBe('paid');
    });

    it('TC-U-44: initial balance=100.50, payment=50.25 -> new balance=50.25', () => {
      // Arrange
      const invoice = { total: 100.50, credit: 0.00, paymentStatus: 'unpaid' };

      // Act
      const result = applyPayment(invoice, 50.25);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.balance_due).toBe(50.25);
      expect(result.updatedInvoice.credit).toBe(50.25);
      expect(result.updatedInvoice.paymentStatus).toBe('partial');
    });

    it('TC-U-45: sequential payments: 200 then 150 on balance=500 -> step 1 balance=300, step 2 balance=150, status="partial"', () => {
      // Arrange
      const initialInvoice = { total: 500.00, credit: 0.00, paymentStatus: 'unpaid' };

      // Act: Step 1 (Payment 200)
      const step1 = applyPayment(initialInvoice, 200.00);
      expect(step1.valid).toBe(true);
      expect(step1.updatedInvoice.balance_due).toBe(300.00);
      expect(step1.updatedInvoice.paymentStatus).toBe('partial');

      // Act: Step 2 (Payment 150)
      const step2 = applyPayment(step1.updatedInvoice, 150.00);

      // Assert: Step 2
      expect(step2.valid).toBe(true);
      expect(step2.updatedInvoice.balance_due).toBe(150.00);
      expect(step2.updatedInvoice.credit).toBe(350.00);
      expect(step2.updatedInvoice.paymentStatus).toBe('partial');
    });
  });

  // =========================================================================
  // 3.3 describe('Invoice status after payment — FR7 / BR3')
  // =========================================================================
  describe('Invoice status after payment — FR7 / BR3', () => {
    it('TC-U-46: payment=500 on balance=500 -> status="paid"', () => {
      // Arrange
      const invoice = { total: 500.00, credit: 0.00, paymentStatus: 'unpaid' };

      // Act
      const result = applyPayment(invoice, 500.00);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.paymentStatus).toBe('paid');
      expect(result.updatedInvoice.balance_due).toBe(0.00);
    });

    it('TC-U-47: payment=499.99 on balance=500 -> status="partial"', () => {
      // Arrange
      const invoice = { total: 500.00, credit: 0.00, paymentStatus: 'unpaid' };

      // Act
      const result = applyPayment(invoice, 499.99);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.paymentStatus).toBe('partial');
      expect(result.updatedInvoice.balance_due).toBe(0.01);
    });

    it('TC-U-48: payment=0.01 on balance=500 -> status="partial"', () => {
      // Arrange
      const invoice = { total: 500.00, credit: 0.00, paymentStatus: 'unpaid' };

      // Act
      const result = applyPayment(invoice, 0.01);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.paymentStatus).toBe('partial');
      expect(result.updatedInvoice.balance_due).toBe(499.99);
    });

    it('TC-U-49: second payment completes invoice -> status="paid"', () => {
      // Arrange (Already partially paid invoice)
      const partialInvoice = { total: 500.00, credit: 300.00, balance_due: 200.00, paymentStatus: 'partial' };

      // Act
      const result = applyPayment(partialInvoice, 200.00);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.updatedInvoice.balance_due).toBe(0.00);
      expect(result.updatedInvoice.credit).toBe(500.00);
      expect(result.updatedInvoice.paymentStatus).toBe('paid');
    });

    it('TC-U-50: attempt payment on status="paid" invoice -> rejected', () => {
      // Arrange
      const fullyPaidInvoice = { total: 500.00, credit: 500.00, balance_due: 0.00, paymentStatus: 'paid' };

      // Act
      const result = applyPayment(fullyPaidInvoice, 50.00);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('cannot apply payment to an already paid invoice');
    });
  });

  // =========================================================================
  // 3.4 describe('MC/DC coverage — BR2 explicit pairs')
  // =========================================================================
  describe('MC/DC coverage — BR2 explicit pairs', () => {
    it('TC-U-51 [MC/DC C1 pair A]: amount=1, balance=500 -> C1=true, C2=true -> accepted', () => {
      // Arrange: Baseline valid condition for C1
      const amount = 1.00;
      const balanceDue = 500.00;

      // Act
      const result = evaluateBR2(amount, balanceDue);

      // Assert
      expect(result.C1).toBe(true);
      expect(result.C2).toBe(true);
      expect(result.outcome).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('TC-U-52 [MC/DC C1 pair B]: amount=0, balance=500 -> C1=false, C2=true -> rejected (C1 is independent)', () => {
      // Arrange: C1 flips to false, C2 remains true (0 <= 500)
      const amount = 0.00;
      const balanceDue = 500.00;

      // Act
      const result = evaluateBR2(amount, balanceDue);

      // Assert
      expect(result.C1).toBe(false);
      expect(result.C2).toBe(true);
      expect(result.outcome).toBe(false);
      expect(result.error).toBe('amount must be greater than 0');
    });

    it('TC-U-53 [MC/DC C2 pair A]: amount=100, balance=500 -> C1=true, C2=true -> accepted', () => {
      // Arrange: Baseline valid condition for C2
      const amount = 100.00;
      const balanceDue = 500.00;

      // Act
      const result = evaluateBR2(amount, balanceDue);

      // Assert
      expect(result.C1).toBe(true);
      expect(result.C2).toBe(true);
      expect(result.outcome).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('TC-U-54 [MC/DC C2 pair B]: amount=600, balance=500 -> C1=true, C2=false -> rejected (C2 is independent)', () => {
      // Arrange: C2 flips to false (600 <= 500 is false), C1 remains true
      const amount = 600.00;
      const balanceDue = 500.00;

      // Act
      const result = evaluateBR2(amount, balanceDue);

      // Assert
      expect(result.C1).toBe(true);
      expect(result.C2).toBe(false);
      expect(result.outcome).toBe(false);
      expect(result.error).toBe('payment exceeds outstanding balance');
    });

    it('TC-U-55: numeric-string amount rejected -> "amount must be greater than 0"', () => {
      const defaultInvoice = {
        _id: 'inv_pay_str',
        total: 500.00,
        credit: 0.00,
        balance_due: 500.00,
        paymentStatus: 'unpaid'
      };
      // Act: passing string '50' instead of number 50
      const result = applyPayment(defaultInvoice, '50');

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('amount must be greater than 0');
    });

    it('TC-U-56: NaN amount rejected -> "amount must be greater than 0"', () => {
      const defaultInvoice = {
        _id: 'inv_pay_nan',
        total: 500.00,
        credit: 0.00,
        balance_due: 500.00,
        paymentStatus: 'unpaid'
      };
      // Act: passing NaN
      const result = applyPayment(defaultInvoice, NaN);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('amount must be greater than 0');
    });

    it('TC-U-57: evaluateBR2(500, 500) boundary condition asserts C2 === true at exact balance limit', () => {
      // Arrange & Act
      const result = evaluateBR2(500, 500);

      // Assert
      expect(result.C1).toBe(true);
      expect(result.C2).toBe(true);
      expect(result.outcome).toBe(true);
      expect(result.error).toBeUndefined();
    });
  });

});
