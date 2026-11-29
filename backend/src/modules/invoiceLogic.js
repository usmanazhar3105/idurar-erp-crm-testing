/**
 * Invoice Business Logic Module for IDURAR ERP/CRM
 * Enforces BR1 (Positive Quantity/Price), BR4 (Future Due Date), and FR1-FR4.
 */

/**
 * Calculates line item totals and invoice grand total (FR1)
 * Uses high-precision arithmetic to prevent floating point drift.
 * @param {Array<{quantity: number, price: number}>} items
 * @param {number} taxRate - Percentage (e.g. 0 or 15)
 * @param {number} discount - Fixed discount amount
 * @returns {{subTotal: number, taxTotal: number, total: number}}
 */
function calculateInvoiceTotals(items = [], taxRate = 0, discount = 0) {
  if (!Array.isArray(items) || items.length === 0) {
    return { subTotal: 0, taxTotal: 0, total: 0 };
  }

  let subTotal = 0;
  for (const item of items) {
    const itemTotal = Math.round(Number(item.quantity) * Number(item.price) * 100) / 100;
    subTotal += itemTotal;
  }
  subTotal = Math.round(subTotal * 100) / 100;

  const taxTotal = Math.round(subTotal * (Number(taxRate) / 100) * 100) / 100;
  const grandTotal = Math.max(0, Math.round((subTotal + taxTotal - Number(discount)) * 100) / 100);

  return {
    subTotal,
    taxTotal,
    total: grandTotal
  };
}

/**
 * Validates invoice line items (FR2 / BR1)
 * @param {Array<{quantity: any, price: any}>} items
 * @returns {{valid: boolean, error?: string}}
 */
function validateLineItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return { valid: false, error: 'Invoice must contain at least one line item' };
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i];

    // Quantity validation
    if (item.quantity === null || item.quantity === undefined || typeof item.quantity === 'string' && isNaN(Number(item.quantity))) {
      return { valid: false, error: 'quantity must be a valid number' };
    }
    const qty = Number(item.quantity);
    if (isNaN(qty) || qty <= 0) {
      return { valid: false, error: 'quantity must be greater than 0' };
    }

    // Price validation
    if (item.price === null || item.price === undefined || typeof item.price === 'string' && isNaN(Number(item.price))) {
      return { valid: false, error: 'price must be a valid number' };
    }
    const prc = Number(item.price);
    if (isNaN(prc) || prc <= 0) {
      return { valid: false, error: 'price must be greater than 0' };
    }
  }

  return { valid: true };
}

/**
 * Validates that invoice due date is a valid future date (FR3 / BR4)
 * @param {string|Date} dueDate
 * @param {Date} [referenceDate] - Default to current time
 * @returns {{valid: boolean, error?: string}}
 */
function validateDueDate(dueDate, referenceDate = new Date()) {
  if (!dueDate) {
    return { valid: false, error: 'due date is required' };
  }

  const parsedDate = new Date(dueDate);
  if (isNaN(parsedDate.getTime())) {
    return { valid: false, error: 'due date must be a valid date' };
  }

  // Normalize both dates to UTC midnight to avoid local timezone offset artifacts
  const today = new Date(Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  ));

  const targetDate = new Date(Date.UTC(
    parsedDate.getUTCFullYear(),
    parsedDate.getUTCMonth(),
    parsedDate.getUTCDate()
  ));

  // Must be strictly greater than today (strictly future)
  if (targetDate.getTime() <= today.getTime()) {
    return { valid: false, error: 'due date must be a valid future date' };
  }

  return { valid: true };
}

/**
 * Initializes a new invoice entity structure (FR4)
 * @param {object} invoiceData
 * @returns {object}
 */
function createInvoiceEntity(invoiceData) {
  const lineItemValidation = validateLineItems(invoiceData.items);
  if (!lineItemValidation.valid) {
    throw new Error(lineItemValidation.error);
  }

  const dueDateValidation = validateDueDate(invoiceData.expiredDate);
  if (!dueDateValidation.valid) {
    throw new Error(dueDateValidation.error);
  }

  const totals = calculateInvoiceTotals(invoiceData.items, invoiceData.taxRate || 0, invoiceData.discount || 0);

  return {
    client: invoiceData.client,
    number: invoiceData.number || 'INV-1001',
    year: new Date().getFullYear(),
    date: invoiceData.date || new Date().toISOString(),
    expiredDate: new Date(invoiceData.expiredDate).toISOString(),
    items: invoiceData.items.map(it => ({
      itemName: it.itemName,
      quantity: Number(it.quantity),
      price: Number(it.price),
      total: Math.round(Number(it.quantity) * Number(it.price) * 100) / 100
    })),
    subTotal: totals.subTotal,
    taxRate: invoiceData.taxRate || 0,
    taxTotal: totals.taxTotal,
    total: totals.total,
    credit: 0,
    balance_due: totals.total,
    paid_amount: 0,
    paymentStatus: 'unpaid',
    createdAt: new Date().toISOString()
  };
}

module.exports = {
  calculateInvoiceTotals,
  validateLineItems,
  validateDueDate,
  createInvoiceEntity
};
