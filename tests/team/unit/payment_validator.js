/**
 * Business Rule Validation Function for Payment Processing
 * Extracted from IDURAR ERP/CRM payment logic to allow isolated unit testing.
 * Implements BR1, BR2, and BR3.
 */
function validatePayment({ amount, balanceDue, paymentStatus }) {
  // BR3: A payment against an already "paid" invoice is rejected
  if (paymentStatus === 'paid') {
    return { valid: false, reason: 'invoice is already fully paid' };
  }

  // BR1: Any payment amount must be > 0
  if (amount <= 0) {
    return { valid: false, reason: 'amount must be > 0' };
  }

  // BR2: (payment_amount > 0) AND (payment_amount <= invoice_balance_due)
  if (amount > balanceDue) {
    return { valid: false, reason: 'payment exceeds balance due' };
  }

  // Calculate new state
  const remaining = balanceDue - amount;
  const nextStatus = remaining === 0 ? 'paid' : 'partially';

  return {
    valid: true,
    remainingBalance: remaining,
    nextStatus: nextStatus
  };
}

module.exports = { validatePayment };
