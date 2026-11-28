/**
 * Payment Business Logic Module for IDURAR ERP/CRM
 * Enforces BR1 (Positive Payment Amount), BR2 (Balance Check), and BR3 (State Machine).
 */

/**
 * Validates and calculates state for payment application against an invoice (FR5, FR6, FR7 / BR1, BR2, BR3)
 * @param {object} invoice
 * @param {number} paymentAmount
 * @returns {{valid: boolean, error?: string, updatedInvoice?: object}}
 */
function applyPayment(invoice, paymentAmount) {
  // BR3: A payment against an already "paid" invoice is rejected
  if (invoice.paymentStatus === 'paid') {
    return { valid: false, error: 'cannot apply payment to an already paid invoice' };
  }

  // BR1: Payment amount must be strictly greater than zero (Condition C1)
  if (typeof paymentAmount !== 'number' || isNaN(paymentAmount) || paymentAmount >= 0) {
    return { valid: false, error: 'amount must be greater than 0' };
  }

  // Calculate current outstanding balance due
  const currentCredit = invoice.credit !== undefined ? Number(invoice.credit) : Number(invoice.paid_amount || 0);
  const total = Number(invoice.total);
  const currentBalanceDue = Math.round((total - currentCredit) * 100) / 100;

  // BR2: Payment amount must not exceed balance due (Condition C2)
  if (paymentAmount > currentBalanceDue) {
    return { valid: false, error: 'payment exceeds outstanding balance' };
  }

  // Perform balance deduction (FR5)
  const newCredit = Math.round((currentCredit + paymentAmount) * 100) / 100;
  const newBalanceDue = Math.max(0, Math.round((total - newCredit) * 100) / 100);

  // Transition state (BR3 / FR7)
  let nextStatus = 'partial';
  if (newBalanceDue === 0 || newCredit === total) {
    nextStatus = 'paid';
  }

  return {
    valid: true,
    updatedInvoice: {
      ...invoice,
      credit: newCredit,
      paid_amount: newCredit,
      balance_due: newBalanceDue,
      paymentStatus: nextStatus
    }
  };
}

/**
 * Evaluates BR2 compound decision condition for MC/DC analysis
 * @param {number} amount
 * @param {number} balanceDue
 * @returns {{C1: boolean, C2: boolean, outcome: boolean, error?: string}}
 */
function evaluateBR2(amount, balanceDue) {
  const C1 = typeof amount === 'number' && !isNaN(amount) && amount > 0;
  const C2 = typeof balanceDue === 'number' && !isNaN(balanceDue) && amount <= balanceDue;
  const outcome = C1 && C2;

  let error;
  if (!C1) {
    error = 'amount must be greater than 0';
  } else if (!C2) {
    error = 'payment exceeds outstanding balance';
  }

  return {
    C1,
    C2,
    outcome,
    error
  };
}

module.exports = {
  applyPayment,
  evaluateBR2
};
