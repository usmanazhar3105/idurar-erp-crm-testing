/**
 * Unit Test Suite: Invoice Business Logic
 * Verification of FR1, FR2, FR3, FR4, BR1, BR4, and BR3
 * Test Cases: TC-U-01 through TC-U-33
 */
import { describe, it, expect, vi } from 'vitest';
import {
  calculateInvoiceTotals,
  validateLineItems,
  validateDueDate,
  createInvoiceEntity
} from '../../../backend/src/modules/invoiceLogic';
import { applyPayment } from '../../../backend/src/modules/paymentLogic';

describe('Invoice Business Logic Unit Tests', () => {

  // =========================================================================
  // 2.1 describe('Invoice total calculation — FR1')
  // =========================================================================
  describe('Invoice total calculation — FR1', () => {
    it('TC-U-01: single line item — qty=2, price=50 -> total=100', () => {
      // Arrange
      const items = [{ quantity: 2, price: 50.00 }];
      const taxRate = 0;
      const discount = 0;

      // Act
      const result = calculateInvoiceTotals(items, taxRate, discount);

      // Assert
      expect(result.subTotal).toBe(100.00);
      expect(result.taxTotal).toBe(0.00);
      expect(result.total).toBe(100.00);
    });

    it('TC-U-02: multiple line items — 3 items with different qty/price -> correct sum', () => {
      // Arrange
      const items = [
        { quantity: 2, price: 150.00 }, // 300.00
        { quantity: 1, price: 200.00 }, // 200.00
        { quantity: 3, price: 25.50 }   // 76.50
      ];
      const taxRate = 10; // 10% tax on 576.50 = 57.65
      const discount = 26.50; // Grand total = 576.50 + 57.65 - 26.50 = 607.65

      // Act
      const result = calculateInvoiceTotals(items, taxRate, discount);

      // Assert
      expect(result.subTotal).toBe(576.50);
      expect(result.taxTotal).toBe(57.65);
      expect(result.total).toBe(607.65);
    });

    it('TC-U-03: fractional quantities — qty=1.5, price=10 -> total=15', () => {
      // Arrange
      const items = [{ quantity: 1.5, price: 10.00 }];

      // Act
      const result = calculateInvoiceTotals(items);

      // Assert
      expect(result.subTotal).toBe(15.00);
      expect(result.total).toBe(15.00);
    });

    it('TC-U-04: single item qty=1, price=0.01 -> total=0.01 (minimum valid values)', () => {
      // Arrange
      const items = [{ quantity: 1, price: 0.01 }];

      // Act
      const result = calculateInvoiceTotals(items);

      // Assert
      expect(result.subTotal).toBe(0.01);
      expect(result.total).toBe(0.01);
    });

    it('TC-U-05: large values — qty=1000, price=999.99 -> total=999990', () => {
      // Arrange
      const items = [{ quantity: 1000, price: 999.99 }];

      // Act
      const result = calculateInvoiceTotals(items);

      // Assert
      expect(result.subTotal).toBe(999990.00);
      expect(result.total).toBe(999990.00);
    });

    it('TC-U-05b: empty items array -> returns 0 totals', () => {
      // Arrange & Act
      const resultEmpty = calculateInvoiceTotals([]);
      const resultNonArray = calculateInvoiceTotals(null);

      // Assert
      expect(resultEmpty).toEqual({ subTotal: 0, taxTotal: 0, total: 0 });
      expect(resultNonArray).toEqual({ subTotal: 0, taxTotal: 0, total: 0 });
    });
  });

  // =========================================================================
  // 2.2 describe('Invoice line item validation — FR2 / BR1')
  // =========================================================================
  describe('Invoice line item validation — FR2 / BR1', () => {
    it('TC-U-06: qty=0 -> rejected with message "quantity must be greater than 0"', () => {
      // Arrange
      const items = [{ quantity: 0, price: 100.00 }];

      // Act
      const result = validateLineItems(items);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('quantity must be greater than 0');
    });

    it('TC-U-07: qty=-1 -> rejected', () => {
      // Arrange
      const items = [{ quantity: -1, price: 100.00 }];

      // Act
      const result = validateLineItems(items);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('quantity must be greater than 0');
    });

    it('TC-U-08: price=0 -> rejected with message "price must be greater than 0"', () => {
      // Arrange
      const items = [{ quantity: 2, price: 0 }];

      // Act
      const result = validateLineItems(items);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('price must be greater than 0');
    });

    it('TC-U-09: price=-5 -> rejected', () => {
      // Arrange
      const items = [{ quantity: 2, price: -5.00 }];

      // Act
      const result = validateLineItems(items);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('price must be greater than 0');
    });

    it('TC-U-09b: price as non-numeric string -> rejected with "price must be a valid number"', () => {
      // Arrange
      const items = [{ quantity: 2, price: 'abc' }];

      // Act
      const result = validateLineItems(items);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('price must be a valid number');
    });

    it('TC-U-10: qty=0.001 -> accepted (above zero boundary)', () => {
      // Arrange
      const items = [{ quantity: 0.001, price: 100.00 }];

      // Act
      const result = validateLineItems(items);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('TC-U-11: price=0.001 -> accepted (above zero boundary)', () => {
      // Arrange
      const items = [{ quantity: 1, price: 0.001 }];

      // Act
      const result = validateLineItems(items);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('TC-U-12: qty=null -> rejected', () => {
      // Arrange
      const items = [{ quantity: null, price: 50.00 }];

      // Act
      const result = validateLineItems(items);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('quantity must be a valid number');
    });

    it('TC-U-13: qty=undefined -> rejected', () => {
      // Arrange
      const items = [{ quantity: undefined, price: 50.00 }];

      // Act
      const result = validateLineItems(items);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('quantity must be a valid number');
    });

    it('TC-U-14: qty="abc" (non-numeric) -> rejected', () => {
      // Arrange
      const items = [{ quantity: 'abc', price: 50.00 }];

      // Act
      const result = validateLineItems(items);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('quantity must be a valid number');
    });

    it('TC-U-15: all items valid -> passes validation, returns true', () => {
      // Arrange
      const items = [
        { quantity: 2, price: 150.00 },
        { quantity: 1, price: 200.00 }
      ];

      // Act
      const result = validateLineItems(items);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });
  });

  // =========================================================================
  // 2.3 describe('Invoice due date validation — FR3 / BR4')
  // =========================================================================
  describe('Invoice due date validation — FR3 / BR4', () => {
    const fixedNow = new Date('2026-11-21T12:00:00.000Z');

    it('TC-U-16: due date = tomorrow -> accepted', () => {
      // Arrange
      const tomorrow = '2026-11-22T00:00:00.000Z';

      // Act
      const result = validateDueDate(tomorrow, fixedNow);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('TC-U-17: due date = today -> rejected (must be future, not today)', () => {
      // Arrange
      const today = '2026-11-21T18:00:00.000Z';

      // Act
      const result = validateDueDate(today, fixedNow);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('due date must be a valid future date');
    });

    it('TC-U-18: due date = yesterday -> rejected', () => {
      // Arrange
      const yesterday = '2026-11-20T00:00:00.000Z';

      // Act
      const result = validateDueDate(yesterday, fixedNow);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('due date must be a valid future date');
    });

    it('TC-U-19: due date = "not-a-date" -> rejected', () => {
      // Arrange
      const invalidDateStr = 'not-a-date';

      // Act
      const result = validateDueDate(invalidDateStr, fixedNow);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('due date must be a valid date');
    });

    it('TC-U-20: due date = null -> rejected', () => {
      // Arrange
      const nullDate = null;

      // Act
      const result = validateDueDate(nullDate, fixedNow);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('due date is required');
    });

    it('TC-U-21: due date = undefined -> rejected', () => {
      // Arrange
      const undefDate = undefined;

      // Act
      const result = validateDueDate(undefDate, fixedNow);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('due date is required');
    });

    it('TC-U-22: due date = "2099-12-31" -> accepted (far future)', () => {
      // Arrange
      const farFutureDate = '2099-12-31T23:59:59.999Z';

      // Act
      const result = validateDueDate(farFutureDate, fixedNow);

      // Assert
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('TC-U-23: due date = "2020-01-01" -> rejected (past date)', () => {
      // Arrange
      const pastDate = '2020-01-01T00:00:00.000Z';

      // Act
      const result = validateDueDate(pastDate, fixedNow);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('due date must be a valid future date');
    });
  });

  // =========================================================================
  // 2.4 describe('Invoice initial state — FR4')
  // =========================================================================
  describe('Invoice initial state — FR4', () => {
    const validPayload = {
      client: '65f0a1b2c3d4e5f678900001',
      number: 'INV-2026-0001',
      expiredDate: '2026-12-31T00:00:00.000Z',
      items: [
        { itemName: 'Item 1', quantity: 2, price: 150.00 },
        { itemName: 'Item 2', quantity: 1, price: 200.00 }
      ]
    };

    it('TC-U-24: new invoice -> status must equal "unpaid"', () => {
      // Arrange & Act
      const invoice = createInvoiceEntity(validPayload);

      // Assert
      expect(invoice.paymentStatus).toBe('unpaid');
    });

    it('TC-U-25: new invoice -> balance_due must equal total amount', () => {
      // Arrange & Act
      const invoice = createInvoiceEntity(validPayload);

      // Assert
      expect(invoice.total).toBe(500.00);
      expect(invoice.balance_due).toBe(500.00);
      expect(invoice.balance_due).toBe(invoice.total);
    });

    it('TC-U-26: new invoice -> paid_amount must equal 0', () => {
      // Arrange & Act
      const invoice = createInvoiceEntity(validPayload);

      // Assert
      expect(invoice.paid_amount).toBe(0.00);
      expect(invoice.credit).toBe(0.00);
    });

    it('TC-U-27: new invoice -> createdAt must be populated', () => {
      // Arrange & Act
      const invoice = createInvoiceEntity(validPayload);

      // Assert
      expect(invoice.createdAt).toBeDefined();
      expect(new Date(invoice.createdAt).getTime()).not.toBeNaN();
    });

    it('TC-U-27b: createInvoiceEntity with invalid items -> throws Error', () => {
      // Arrange
      const invalidPayload = {
        client: '65f0a1b2c3d4e5f678900001',
        expiredDate: '2026-12-31T00:00:00.000Z',
        items: []
      };

      // Act & Assert
      expect(() => createInvoiceEntity(invalidPayload)).toThrow('Invoice must contain at least one line item');
    });

    it('TC-U-27c: createInvoiceEntity with invalid due date -> throws Error', () => {
      // Arrange
      const invalidPayload = {
        client: '65f0a1b2c3d4e5f678900001',
        expiredDate: '2020-01-01T00:00:00.000Z', // past date
        items: [{ itemName: 'Item 1', quantity: 1, price: 100 }]
      };

      // Act & Assert
      expect(() => createInvoiceEntity(invalidPayload)).toThrow('due date must be a valid future date');
    });

    it('TC-U-27d: createInvoiceEntity default number fallback -> assigns "INV-1001"', () => {
      // Arrange
      const payloadWithoutNumber = {
        client: '65f0a1b2c3d4e5f678900001',
        expiredDate: '2026-12-31T00:00:00.000Z',
        items: [{ itemName: 'Item 1', quantity: 1, price: 100 }]
      };

      // Act
      const invoice = createInvoiceEntity(payloadWithoutNumber);

      // Assert
      expect(invoice.number).toBe('INV-1001');
    });
  });

  // =========================================================================
  // 2.5 describe('Invoice state transitions — BR3')
  // =========================================================================
  describe('Invoice state transitions — BR3', () => {
    const baseInvoice = {
      _id: 'inv_100',
      total: 500.00,
      credit: 0.00,
      balance_due: 500.00,
      paid_amount: 0.00,
      paymentStatus: 'unpaid'
    };

    it('TC-U-28: apply partial payment -> status becomes "partial"', () => {
      // Arrange
      const paymentAmount = 200.00;

      // Act
      const outcome = applyPayment(baseInvoice, paymentAmount);

      // Assert
      expect(outcome.valid).toBe(true);
      expect(outcome.updatedInvoice.paymentStatus).toBe('partial');
      expect(outcome.updatedInvoice.balance_due).toBe(300.00);
      expect(outcome.updatedInvoice.paid_amount).toBe(200.00);
    });

    it('TC-U-29: apply full payment -> status becomes "paid"', () => {
      // Arrange
      const paymentAmount = 500.00;

      // Act
      const outcome = applyPayment(baseInvoice, paymentAmount);

      // Assert
      expect(outcome.valid).toBe(true);
      expect(outcome.updatedInvoice.paymentStatus).toBe('paid');
      expect(outcome.updatedInvoice.balance_due).toBe(0.00);
      expect(outcome.updatedInvoice.paid_amount).toBe(500.00);
    });

    it('TC-U-30: apply overpayment -> rejected, status stays "unpaid"', () => {
      // Arrange
      const overpaymentAmount = 600.00;

      // Act
      const outcome = applyPayment(baseInvoice, overpaymentAmount);

      // Assert
      expect(outcome.valid).toBe(false);
      expect(outcome.error).toBe('payment exceeds outstanding balance');
      expect(baseInvoice.paymentStatus).toBe('unpaid');
      expect(baseInvoice.balance_due).toBe(500.00);
    });

    it('TC-U-31: apply payment to "paid" invoice -> rejected', () => {
      // Arrange
      const paidInvoice = {
        _id: 'inv_200',
        total: 500.00,
        credit: 500.00,
        balance_due: 0.00,
        paid_amount: 500.00,
        paymentStatus: 'paid'
      };

      // Act
      const outcome = applyPayment(paidInvoice, 50.00);

      // Assert
      expect(outcome.valid).toBe(false);
      expect(outcome.error).toBe('cannot apply payment to an already paid invoice');
    });

    it('TC-U-32: apply zero payment -> rejected (BR1)', () => {
      // Arrange
      const zeroAmount = 0.00;

      // Act
      const outcome = applyPayment(baseInvoice, zeroAmount);

      // Assert
      expect(outcome.valid).toBe(false);
      expect(outcome.error).toBe('amount must be greater than 0');
    });

    it('TC-U-33: apply negative payment -> rejected (BR1)', () => {
      // Arrange
      const negativeAmount = -50.00;

      // Act
      const outcome = applyPayment(baseInvoice, negativeAmount);

      // Assert
      expect(outcome.valid).toBe(false);
      expect(outcome.error).toBe('amount must be greater than 0');
    });
  });

});
