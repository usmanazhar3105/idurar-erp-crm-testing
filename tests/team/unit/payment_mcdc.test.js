const { describe, it, expect } = require('vitest');
const { validatePayment } = require('./payment_validator');

describe('Payment validation — MC/DC coverage', () => {
  // TC1: Baseline valid payment (C1=True, C2=True -> Accept)
  it('MC/DC Baseline: valid payment accepted (C1 true, C2 true)', () => {
    expect(validatePayment({ amount: 200, balanceDue: 500, paymentStatus: 'unpaid' }))
      .toEqual({ valid: true, remainingBalance: 300, nextStatus: 'partially' });
  });

  // TC2 (Pair for C2 with TC1): C2 flips to False (amount > balanceDue), C1 remains True -> Reject
  it('MC/DC C2: overpayment rejected (C1 true, C2 false)', () => {
    expect(validatePayment({ amount: 600, balanceDue: 500, paymentStatus: 'unpaid' }))
      .toEqual({ valid: false, reason: 'payment exceeds balance due' });
  });

  // TC3 (Pair for C1 with TC1): C1 flips to False (amount <= 0), C2 remains True (0 <= 500) -> Reject
  it('MC/DC C1: amount=0 rejected (C1 false, C2 true)', () => {
    expect(validatePayment({ amount: 0, balanceDue: 500, paymentStatus: 'unpaid' }))
      .toEqual({ valid: false, reason: 'amount must be > 0' });
  });
});
