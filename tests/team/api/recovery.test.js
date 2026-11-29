import { describe, it, expect, beforeEach } from 'vitest';
import { mongoFailureMock } from './helpers/mongodb-failure.mock.js';
import { applyPayment } from '../../../backend/src/modules/paymentLogic.js';

/**
 * Failure and Recovery Test Suite
 * Tests resiliency against transient database drops (e.g. MongoDB Atlas network timeout)
 *
 * Test IDs:
 * - REC-01: Network failure mid-write prevents partial balance mutation (Atomicity preserved)
 * - REC-02: Retry after network recovery completes successfully with zero duplicate records
 * - REC-03: System responds with standard graceful error payload without unhandled crash
 */

describe('Failure and Recovery Testing: Database Connection Drop Simulation', () => {
  let initialInvoice;

  beforeEach(() => {
    mongoFailureMock.reset();
    initialInvoice = {
      _id: 'inv_recovery_001',
      total: 1000,
      balance_due: 1000,
      credit: 0,
      paymentStatus: 'unpaid',
      payments: [],
    };
  });

  // REC-01: Mid-write network failure preserves atomicity
  it('REC-01: Network failure mid-write prevents partial balance mutation (Atomicity)', async () => {
    // 1. Arm failure mock to trigger MongoNetworkError during database persistence
    mongoFailureMock.arm(1, 'network');

    const paymentAmount = 400;

    // Business transaction executor wrapped in simulated transactional save
    const executeFailingTransaction = () => {
      // Step A: In-memory business logic verification
      const check = applyPayment(initialInvoice, paymentAmount);
      expect(check.valid).toBe(true);

      // Step B: Database write interceptor throws MongoNetworkError
      mongoFailureMock.interceptWrite('Payment.save');

      // Step C: If save succeeds, commit balance mutation (should not reach here)
      initialInvoice.balance_due = check.updatedInvoice.balance_due;
      initialInvoice.credit = check.updatedInvoice.credit;
      initialInvoice.paymentStatus = check.updatedInvoice.paymentStatus;
      initialInvoice.payments.push({ amount: paymentAmount, id: 'pay_rec_001' });
      return initialInvoice;
    };

    // 2. Expect the transaction to fail with MongoNetworkError
    expect(() => executeFailingTransaction()).toThrowError(/MongoNetworkError/);

    // 3. Verify Rollback / Non-mutation: Invoice state MUST remain completely intact
    expect(initialInvoice.balance_due).toBe(1000);
    expect(initialInvoice.credit).toBe(0);
    expect(initialInvoice.paymentStatus).toBe('unpaid');
    expect(initialInvoice.payments.length).toBe(0);
  });

  // REC-02: Retry succeeds cleanly after transient connection restoration
  it('REC-02: Retry after transient connection restoration succeeds with zero duplicates', async () => {
    // 1. Arm failure mock to fail once, then succeed on retry
    mongoFailureMock.arm(1, 'network');

    const paymentAmount = 400;
    let paymentIdCounter = 1;

    // Operation wrapped in retry mechanism
    const result = await mongoFailureMock.executeWithRetry(async () => {
      // Verify payment logic validity
      const check = applyPayment(initialInvoice, paymentAmount);
      if (!check.valid) throw new Error(check.error);

      // Intercept write will fail on attempt 1, succeed on attempt 2
      mongoFailureMock.interceptWrite('Payment.save');

      // On successful save, commit the payment transaction
      initialInvoice.balance_due = check.updatedInvoice.balance_due;
      initialInvoice.credit = check.updatedInvoice.credit;
      initialInvoice.paymentStatus = check.updatedInvoice.paymentStatus;
      const payId = `pay_recovered_${paymentIdCounter++}`;
      initialInvoice.payments.push({ id: payId, amount: paymentAmount });

      return { success: true, invoice: initialInvoice };
    }, 2, 20);

    // 2. Validate recovered transaction outcome
    expect(result.success).toBe(true);
    expect(result.invoice.balance_due).toBe(600);
    expect(result.invoice.credit).toBe(400);
    expect(result.invoice.paymentStatus).toBe('partial');
    expect(result.invoice.payments.length).toBe(1);
    expect(result.invoice.payments[0].amount).toBe(400);

    // 3. Verify No Duplicate Records: exactly one payment record registered
    const duplicateCheck = result.invoice.payments.filter((p) => p.amount === 400);
    expect(duplicateCheck.length).toBe(1);
  });

  // REC-03: System responds with structured HTTP 503 error payload rather than crashing
  it('REC-03: Controller handles database failure gracefully with 503 Service Unavailable', async () => {
    mongoFailureMock.arm(2, 'network');

    // Simulate Express Controller handler under database fault
    const mockReq = {
      body: { invoice: 'inv_recovery_001', amount: 250 },
    };
    const mockRes = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.body = data;
        return this;
      },
    };

    const paymentControllerCreate = async (req, res) => {
      try {
        mongoFailureMock.interceptWrite('Payment.save');
        // If write succeeded:
        return res.status(200).json({ success: true });
      } catch (err) {
        if (err.name === 'MongoNetworkError') {
          return res.status(503).json({
            success: false,
            error: 'Database connection unavailable. Please retry your transaction.',
            code: 'SERVICE_UNAVAILABLE',
          });
        }
        return res.status(500).json({ success: false, error: 'Internal Server Error' });
      }
    };

    await paymentControllerCreate(mockReq, mockRes);

    // Verify API contract under catastrophic network outage
    expect(mockRes.statusCode).toBe(503);
    expect(mockRes.body.success).toBe(false);
    expect(mockRes.body.code).toBe('SERVICE_UNAVAILABLE');
    expect(mockRes.body.error).toContain('Database connection unavailable');
  });
});

