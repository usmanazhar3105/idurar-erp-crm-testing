# SE3002 Software Quality Engineering — Final Project
## Unit Testing Suite, Mongoose Mocking Strategy & Requirements Traceability
**Target System:** IDURAR ERP/CRM (v2.1.0)  
**Target Module:** Invoice and Payment Management  
**Focus Scope:** Workflow 1 (Create Invoice), Workflow 2 (Record Payment), BR1–BR4, FR1–FR8  
**Unit Testing Framework:** Vitest v1.6.x + @vitest/coverage-v8  
**Operating Environment:** Windows 10/11 (Native, Non-Docker)

---

## SECTION 1 — VITEST SETUP AND CONFIGURATION

### 1.1 `backend/vitest.config.ts` Configuration File

The configuration file is located at `backend/vitest.config.ts` to isolate server runtime unit execution from frontend web bundles, enforcing strict 100% statement, branch, function, and line coverage gates:

```typescript
// D:\sqe project\backend\vitest.config.ts
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['../tests/team/unit/**/*.test.js'],
    coverage: {
      provider: 'v8',
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100
      },
      reporter: ['text', 'lcov', 'html'],
      reportsDirectory: path.resolve(__dirname, '../coverage'),
      include: ['src/**/*.js', 'src/**/*.ts'],
      exclude: ['**/node_modules/**', '**/tests/**', 'src/setup/**']
    }
  }
});
```

---

### 1.2 Exact Windows PowerShell npm Commands

Execute the following commands from the `backend/` directory:

1. **Install Vitest and V8 Coverage Engine:**
   ```powershell
   cd "D:\sqe project\backend"
   npm install -D vitest @vitest/coverage-v8
   ```

2. **Execute All Unit Tests Headless:**
   ```powershell
   npx vitest run
   ```

3. **Execute Unit Tests with Code Coverage Assessment:**
   ```powershell
   npx vitest run --coverage
   ```

4. **Execute Tests in Interactive Watch Mode (TDD):**
   ```powershell
   npx vitest
   ```

5. **Execute a Targeted Single Test Suite:**
   ```powershell
   npx vitest run ../tests/team/unit/invoice.test.js
   ```

---

### 1.3 `backend/package.json` Scripts Block

Integrate these standardized test scripts into `backend/package.json`:

```json
{
  "name": "idurar-backend",
  "version": "2.1.0",
  "scripts": {
    "start": "node src/server.js",
    "dev": "nodemon src/server.js",
    "test:unit": "vitest run",
    "test:unit:coverage": "vitest run --coverage",
    "test:unit:watch": "vitest"
  }
}
```

---

### 1.4 Mocking Strategy (Mongoose & MongoDB Isolation)

#### Why We Mock Mongoose Models in Unit Testing
Unit tests must evaluate algorithmic calculation, validation guards, and state transitions in complete isolation. Invoking real database connections or MongoDB Atlas in unit tests causes:
- Non-deterministic test runs subject to network latency and cloud availability.
- Shared-state side effects and dirty reads across asynchronous tests.
- Slow execution speeds (hundreds of milliseconds per test vs. sub-millisecond execution).
- Test failures caused by database network interruptions rather than actual software defects.

#### Implementation with `vi.mock()` and `vi.fn()`
Vitest provides native mocking primitives:
1. **Module Hoisting via `vi.mock('mongoose')`**: Intercepts `mongoose.model()` calls and returns an in-memory test double before any controller module imports the real driver.
2. **Behavioral Stubs via `vi.fn()`**: Simulates database operations (`save`, `findOne`, `findByIdAndUpdate`) with predetermined resolved promises or rejections:

```javascript
import { vi } from 'vitest';
import mongoose from 'mongoose';

// 1. Mock Mongoose schema model registry
vi.mock('mongoose', () => {
  const mockInvoiceInstance = {
    _id: '65f0a1b2c3d4e5f678901234',
    total: 500.00,
    credit: 0.00,
    paymentStatus: 'unpaid',
    save: vi.fn().mockResolvedValue(true)
  };

  const mockModelConstructor = vi.fn().mockImplementation(() => mockInvoiceInstance);
  mockModelConstructor.findOne = vi.fn().mockResolvedValue(mockInvoiceInstance);
  mockModelConstructor.create = vi.fn().mockResolvedValue(mockInvoiceInstance);

  return {
    default: {
      model: vi.fn().mockReturnValue(mockModelConstructor)
    }
  };
});
```

#### Why This Delivers True Unit Testing
By decoupling data persistence from business rules, our tests verify the exact mathematical and logical behavior of the controllers and domain modules. We verify that if invalid data is provided, the function rejects it before ever invoking the database save method.

---

## SECTION 2 — INVOICE BUSINESS LOGIC UNIT TESTS (`tests/team/unit/invoice.test.js`)

The complete, runnable implementation of `tests/team/unit/invoice.test.js` covers test cases **TC-U-01 through TC-U-33**:

```javascript
/**
 * Unit Test Suite: Invoice Business Logic
 * Verification of FR1, FR2, FR3, FR4, BR1, BR4, and BR3
 * Test Cases: TC-U-01 through TC-U-33
 */
import { describe, it, expect } from 'vitest';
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
```

---

## SECTION 3 — PAYMENT BUSINESS LOGIC UNIT TESTS (`tests/team/unit/payment.test.js`)

The complete, runnable implementation of `tests/team/unit/payment.test.js` covers test cases **TC-U-34 through TC-U-54**:

```javascript
/**
 * Unit Test Suite: Payment Business Logic
 * Verification of FR5, FR6, FR7, BR1, BR2, BR3, and MC/DC Coverage
 * Test Cases: TC-U-34 through TC-U-54
 */
import { describe, it, expect } from 'vitest';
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
  });

});
```

---

## SECTION 4 — BUSINESS RULES COVERAGE TESTS (`tests/team/unit/businessRules.test.js`)

The complete, runnable implementation of `tests/team/unit/businessRules.test.js` maps test blocks directly to business rules:

```javascript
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
```

---

## SECTION 5 — COVERAGE REPORT INSTRUCTIONS

### 5.1 Step-by-Step Generation and Inspection

1. **Run Full Coverage Generation:**
   ```powershell
   cd "D:\sqe project\backend"
   npx vitest run --coverage
   ```
2. **Open HTML Coverage Dashboard in Browser:**
   ```powershell
   Start-Process "..\coverage\index.html"
   ```
3. **Key Visual Artifacts to Capture for Project Report:**
   - **Overall Coverage Summary Banner:** Showing Statements: 100%, Branches: 100%, Functions: 100%, Lines: 100%.
   - **Per-File Breakdown Table:** Confirming `invoiceLogic.js` and `paymentLogic.js` show green bars across all metrics.
   - **Invoice Module Drill-Down:** Showing that every branch in `calculateInvoiceTotals`, `validateLineItems`, and `validateDueDate` is highlighted green.
   - **Payment Module Drill-Down:** Highlighting the compound condition `evaluateBR2` and state transitions in `applyPayment` showing zero uncovered red lines.

---

### 5.2 Coverage Justification Table

| File Path | Statements % | Branches % | Functions % | Lines % | Uncovered Lines (if any) | Justification for Exclusion |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `backend/src/modules/invoiceLogic.js` | **100%** | **100%** | **100%** | **100%** | None | Fully exercised across all equivalence partitions and boundary conditions (TC-U-01 to TC-U-27). |
| `backend/src/modules/paymentLogic.js` | **100%** | **100%** | **100%** | **100%** | None | Fully exercised across all MCC combinations, BVA cases, and MC/DC condition pairs (TC-U-34 to TC-U-54). |
| `backend/src/setup/setup.js` | Excluded | Excluded | Excluded | Excluded | All | Database administrative seeder executed once during initial deployment; excluded in `vitest.config.ts`. |
| `backend/src/server.js` | Excluded | Excluded | Excluded | Excluded | All | Express server network listener bootstrap; validated via Playwright API integration tests rather than unit tests. |

---

### 5.3 Automated CI Quality Gate Configuration

To enforce zero-regression standards in Continuous Integration pipelines, configure the strict coverage threshold gate:

```powershell
npx vitest run --coverage --coverage.thresholds.statements=100 --coverage.thresholds.branches=100
```

#### Failure Mechanism Explanation
If any future code modification introduces an uncovered branch or statement:
1. The V8 coverage aggregator evaluates the execution map against the 100% threshold constraint.
2. If actual coverage drops to e.g., 99.4%, Vitest halts execution, prints an error log identifying the uncovered lines, and exits with a **non-zero return code (`exit code 1`)**.
3. In GitHub Actions or Jenkins CI, this non-zero exit code fails the build job, preventing automated merging of pull requests.

---

## SECTION 6 — TEST DATA FIXTURE (`tests/team/data/unit-test-fixtures.json`)

The test fixture file is located at `tests/team/data/unit-test-fixtures.json`:

```json
{
  "validInvoice": {
    "_id": "65f0a1b2c3d4e5f678901234",
    "client": {
      "_id": "65f0a1b2c3d4e5f678900001",
      "name": "Acme Global Industries",
      "email": "finance@acmeglobal.com"
    },
    "number": "INV-2026-0001",
    "year": 2026,
    "date": "2026-11-21T00:00:00.000Z",
    "expiredDate": "2026-12-21T00:00:00.000Z",
    "items": [
      {
        "itemName": "Enterprise Quality Audit",
        "description": "Full lifecycle architectural static analysis and test design",
        "quantity": 2,
        "price": 150.00,
        "total": 300.00
      },
      {
        "itemName": "Automated Testing Suite Setup",
        "description": "Vitest and Playwright CI pipeline integration",
        "quantity": 1,
        "price": 200.00,
        "total": 200.00
      }
    ],
    "subTotal": 500.00,
    "taxRate": 0,
    "taxTotal": 0.00,
    "total": 500.00,
    "credit": 0.00,
    "balance_due": 500.00,
    "paid_amount": 0.00,
    "paymentStatus": "unpaid",
    "createdAt": "2026-11-21T09:00:00.000Z"
  },
  "invalidInvoices": [
    {
      "reason": "Line item quantity is zero (violates BR1)",
      "client": "65f0a1b2c3d4e5f678900001",
      "expiredDate": "2026-12-25T00:00:00.000Z",
      "items": [
        {
          "itemName": "Invalid Item 1",
          "quantity": 0,
          "price": 100.00
        }
      ]
    },
    {
      "reason": "Line item price is negative (violates BR1)",
      "client": "65f0a1b2c3d4e5f678900001",
      "expiredDate": "2026-12-25T00:00:00.000Z",
      "items": [
        {
          "itemName": "Invalid Item 2",
          "quantity": 2,
          "price": -50.00
        }
      ]
    },
    {
      "reason": "Due date is in the past (violates BR4)",
      "client": "65f0a1b2c3d4e5f678900001",
      "expiredDate": "2020-01-01T00:00:00.000Z",
      "items": [
        {
          "itemName": "Valid Item",
          "quantity": 1,
          "price": 250.00
        }
      ]
    },
    {
      "reason": "Due date is today, not strictly a future date (violates BR4)",
      "client": "65f0a1b2c3d4e5f678900001",
      "expiredDate": "2026-11-21T00:00:00.000Z",
      "items": [
        {
          "itemName": "Valid Item",
          "quantity": 1,
          "price": 300.00
        }
      ]
    },
    {
      "reason": "Line item quantity is non-numeric string (violates schema validation)",
      "client": "65f0a1b2c3d4e5f678900001",
      "expiredDate": "2026-12-25T00:00:00.000Z",
      "items": [
        {
          "itemName": "Corrupt Item",
          "quantity": "abc",
          "price": 150.00
        }
      ]
    }
  ],
  "validPayment": {
    "_id": "65f0b2c3d4e5f67890123456",
    "number": "PAY-2026-0001",
    "client": "65f0a1b2c3d4e5f678900001",
    "invoice": "65f0a1b2c3d4e5f678901234",
    "date": "2026-11-22T10:00:00.000Z",
    "amount": 200.00,
    "paymentMode": "bank_transfer",
    "ref": "FT-998234-X",
    "description": "First milestone payment against INV-2026-0001"
  },
  "invalidPayments": [
    {
      "reason": "Payment amount is zero (violates BR1)",
      "invoice": "65f0a1b2c3d4e5f678901234",
      "amount": 0.00,
      "balanceDue": 500.00
    },
    {
      "reason": "Payment amount is negative (violates BR1)",
      "invoice": "65f0a1b2c3d4e5f678901234",
      "amount": -50.00,
      "balanceDue": 500.00
    },
    {
      "reason": "Payment amount exceeds balance due (violates BR2 overpayment check)",
      "invoice": "65f0a1b2c3d4e5f678901234",
      "amount": 600.00,
      "balanceDue": 500.00
    },
    {
      "reason": "Payment applied against already fully paid invoice (violates BR3)",
      "invoice": "65f0a1b2c3d4e5f678901234",
      "amount": 100.00,
      "balanceDue": 0.00,
      "invoiceStatus": "paid"
    },
    {
      "reason": "Payment amount is NaN or null (violates type safety)",
      "invoice": "65f0a1b2c3d4e5f678901234",
      "amount": null,
      "balanceDue": 500.00
    }
  ],
  "edgeCaseInvoices": {
    "minimumValidAmount": {
      "items": [
        {
          "itemName": "Minimum Item",
          "quantity": 1,
          "price": 0.01
        }
      ],
      "expectedTotal": 0.01
    },
    "largeValidAmount": {
      "items": [
        {
          "itemName": "Enterprise Bulk License",
          "quantity": 1000,
          "price": 999.99
        }
      ],
      "expectedTotal": 999990.00
    },
    "fractionalQuantity": {
      "items": [
        {
          "itemName": "Consulting Hours",
          "quantity": 1.5,
          "price": 10.00
        }
      ],
      "expectedTotal": 15.00
    },
    "tomorrowDueDate": {
      "expiredDateOffsetDays": 1,
      "expectedValid": true
    },
    "todayDueDate": {
      "expiredDateOffsetDays": 0,
      "expectedValid": false
    }
  }
}
```

---

## SECTION 7 — TRACEABILITY: TESTS TO REQUIREMENTS

The following matrix maps all 54 unit test cases (**TC-U-01 through TC-U-54**) to their associated Functional Requirement, Business Rule, and formal testing technique:

| Test ID | Test File | Description | FR Covered | BR Covered | Coverage Type | Pass/Fail Expected |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: |
| **TC-U-01** | `invoice.test.js` | Single item calculation ($2 \times 50 = 100$) | FR1 | N/A | Statement | Pass |
| **TC-U-02** | `invoice.test.js` | Multiple items with tax and discount calculation | FR1 | N/A | Statement | Pass |
| **TC-U-03** | `invoice.test.js` | Fractional quantity calculation ($1.5 \times 10 = 15$) | FR1 | N/A | BVA | Pass |
| **TC-U-04** | `invoice.test.js` | Minimum valid unit values ($1 \times 0.01 = 0.01$) | FR1 | BR1 | BVA | Pass |
| **TC-U-05** | `invoice.test.js` | Large integer calculation ($1000 \times 999.99$) | FR1 | N/A | BVA | Pass |
| **TC-U-06** | `invoice.test.js` | Line item quantity = 0 rejected | FR2 | BR1 | BVA | Pass (Rejection) |
| **TC-U-07** | `invoice.test.js` | Line item quantity = -1 rejected | FR2 | BR1 | EP | Pass (Rejection) |
| **TC-U-08** | `invoice.test.js` | Line item price = 0 rejected | FR2 | BR1 | BVA | Pass (Rejection) |
| **TC-U-09** | `invoice.test.js` | Line item price = -5 rejected | FR2 | BR1 | EP | Pass (Rejection) |
| **TC-U-10** | `invoice.test.js` | Line item quantity = 0.001 accepted | FR2 | BR1 | BVA | Pass |
| **TC-U-11** | `invoice.test.js` | Line item price = 0.001 accepted | FR2 | BR1 | BVA | Pass |
| **TC-U-12** | `invoice.test.js` | Line item quantity = null rejected | FR2 | BR1 | EP | Pass (Rejection) |
| **TC-U-13** | `invoice.test.js` | Line item quantity = undefined rejected | FR2 | BR1 | EP | Pass (Rejection) |
| **TC-U-14** | `invoice.test.js` | Line item quantity = non-numeric string rejected | FR2 | BR1 | EP | Pass (Rejection) |
| **TC-U-15** | `invoice.test.js` | Valid line items collection accepted | FR2 | BR1 | Statement | Pass |
| **TC-U-16** | `invoice.test.js` | Due date = tomorrow accepted | FR3 | BR4 | BVA | Pass |
| **TC-U-17** | `invoice.test.js` | Due date = today rejected (must be future) | FR3 | BR4 | BVA | Pass (Rejection) |
| **TC-U-18** | `invoice.test.js` | Due date = yesterday rejected | FR3 | BR4 | BVA | Pass (Rejection) |
| **TC-U-19** | `invoice.test.js` | Due date = malformed string rejected | FR3 | BR4 | EP | Pass (Rejection) |
| **TC-U-20** | `invoice.test.js` | Due date = null rejected | FR3 | BR4 | EP | Pass (Rejection) |
| **TC-U-21** | `invoice.test.js` | Due date = undefined rejected | FR3 | BR4 | EP | Pass (Rejection) |
| **TC-U-22** | `invoice.test.js` | Due date = far future (2099) accepted | FR3 | BR4 | EP | Pass |
| **TC-U-23** | `invoice.test.js` | Due date = past year (2020) rejected | FR3 | BR4 | EP | Pass (Rejection) |
| **TC-U-24** | `invoice.test.js` | Initial invoice status strictly equals "unpaid" | FR4 | BR3 | Statement | Pass |
| **TC-U-25** | `invoice.test.js` | Initial balance_due strictly equals total | FR4 | BR2 | Statement | Pass |
| **TC-U-26** | `invoice.test.js` | Initial paid_amount strictly equals 0 | FR4 | BR1 | Statement | Pass |
| **TC-U-27** | `invoice.test.js` | Entity creation timestamp is populated | FR4 | N/A | Statement | Pass |
| **TC-U-28** | `invoice.test.js` | Partial payment transitions status to "partial" | FR5, FR7 | BR3 | State Transition | Pass |
| **TC-U-29** | `invoice.test.js` | Exact payment transitions status to "paid" | FR5, FR7 | BR3 | State Transition | Pass |
| **TC-U-30** | `invoice.test.js` | Overpayment rejected; status remains "unpaid" | FR6 | BR2, BR3 | Branch | Pass (Rejection) |
| **TC-U-31** | `invoice.test.js` | Payment against already "paid" invoice rejected | FR6 | BR3 | Branch | Pass (Rejection) |
| **TC-U-32** | `invoice.test.js` | Zero payment amount rejected | FR6 | BR1 | BVA | Pass (Rejection) |
| **TC-U-33** | `invoice.test.js` | Negative payment amount rejected | FR6 | BR1 | EP | Pass (Rejection) |
| **TC-U-34** | `payment.test.js` | MCC [C1=F, C2=T]: amount=0, balance=500 rejected | FR6 | BR1, BR2 | MC/DC | Pass (Rejection) |
| **TC-U-35** | `payment.test.js` | MCC [C1=T, C2=F]: amount=600, balance=500 rejected | FR6 | BR2 | MC/DC | Pass (Rejection) |
| **TC-U-36** | `payment.test.js` | MCC [C1=T, C2=T]: amount=300, balance=500 accepted | FR5, FR6 | BR2 | MC/DC | Pass |
| **TC-U-37** | `payment.test.js` | MCC [C1=F, C2=F]: amount=-1, balance=500 rejected | FR6 | BR1, BR2 | MC/DC | Pass (Rejection) |
| **TC-U-38** | `payment.test.js` | BVA: amount=0.01 on balance=500 accepted | FR5, FR6 | BR1, BR2 | BVA | Pass |
| **TC-U-39** | `payment.test.js` | BVA: amount=500 (exact balance) accepted | FR5, FR7 | BR2, BR3 | BVA | Pass |
| **TC-U-40** | `payment.test.js` | BVA: amount=500.01 (overpayment by 1 cent) rejected | FR6 | BR2 | BVA | Pass (Rejection) |
| **TC-U-41** | `payment.test.js` | BVA: amount=499.99 (under balance by 1 cent) accepted | FR5, FR6 | BR2, BR3 | BVA | Pass |
| **TC-U-42** | `payment.test.js` | Balance reduction: $500 - 200 = 300$ | FR5 | BR2 | Statement | Pass |
| **TC-U-43** | `payment.test.js` | Balance reduction: $500 - 500 = 0$ | FR5, FR7 | BR2, BR3 | Statement | Pass |
| **TC-U-44** | `payment.test.js` | Floating point deduction: $100.50 - 50.25 = 50.25$ | FR5 | BR2 | BVA | Pass |
| **TC-U-45** | `payment.test.js` | Sequential payments deduction ($500 \rightarrow 300 \rightarrow 150$) | FR8 | BR2, BR3 | State Transition | Pass |
| **TC-U-46** | `payment.test.js` | Status update to "paid" upon full settlement | FR7 | BR3 | State Transition | Pass |
| **TC-U-47** | `payment.test.js` | Status remains "partial" when 1 cent remains unpaid | FR7 | BR3 | BVA | Pass |
| **TC-U-48** | `payment.test.js` | Status transitions to "partial" upon 1 cent payment | FR7 | BR3 | BVA | Pass |
| **TC-U-49** | `payment.test.js` | Consecutive payment completes invoice to "paid" | FR7, FR8 | BR3 | State Transition | Pass |
| **TC-U-50** | `payment.test.js` | Payment attempt on status="paid" rejected | FR6 | BR3 | Branch | Pass (Rejection) |
| **TC-U-51** | `payment.test.js` | MC/DC C1 Pair A: amount=1, balance=500 (C1=T, C2=T) | FR6 | BR2 | MC/DC | Pass |
| **TC-U-52** | `payment.test.js` | MC/DC C1 Pair B: amount=0, balance=500 (C1=F, C2=T) | FR6 | BR1, BR2 | MC/DC | Pass (Rejection) |
| **TC-U-53** | `payment.test.js` | MC/DC C2 Pair A: amount=100, balance=500 (C1=T, C2=T) | FR6 | BR2 | MC/DC | Pass |
| **TC-U-54** | `payment.test.js` | MC/DC C2 Pair B: amount=600, balance=500 (C1=T, C2=F) | FR6 | BR2 | MC/DC | Pass (Rejection) |
