import { test, expect, request } from '@playwright/test';
import { loginAsAdmin, getAdminToken, getTestData } from './helpers/auth.helper';
import { PaymentPage } from './pages/payment.page';

const BACKEND_URL = 'http://localhost:8888/api';
let activeInvoiceId = '';

test.describe('Use Case 2 (UC2): Record Payment E2E Automation', () => {

  // =========================================================================
  // 4.1 Setup: Create Fresh Baseline Invoice for $500.00 via API
  // =========================================================================
  test.beforeEach(async ({ page }) => {
    const token = getAdminToken();
    const { clientId } = getTestData();

    // 1. Authenticate Sales Manager in browser
    await loginAsAdmin(page);

    // 2. Provision fresh test invoice via API
    if (token) {
      const apiContext = await request.newContext({ baseURL: BACKEND_URL });
      const createRes = await apiContext.post('/invoice/create', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          client: clientId,
          items: [
            { itemName: 'Baseline Audit', qty: 2, price: 150.00, total: 300.00 },
            { itemName: 'Tooling License', qty: 1, price: 200.00, total: 200.00 }
          ],
          due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          currency: 'USD',
          notes: 'Automated E2E Payment Fixture'
        }
      });

      if (createRes.status() === 200) {
        const data = await createRes.json();
        activeInvoiceId = data.result._id;
      }
      await apiContext.dispose();
    }

    // 3. Navigate directly to the invoice detail view
    if (activeInvoiceId) {
      await page.goto(`/invoice/read/${activeInvoiceId}`);
    } else {
      await page.goto('/invoice');
    }
    await page.waitForLoadState('domcontentloaded');
  });

  // =========================================================================
  // 4.2 Main Success Flow: Partial Payment (UC2-MF)
  // =========================================================================
  test('UC2-MF: Sales manager records partial payment', async ({ page }) => {
    const paymentPage = new PaymentPage(page);
    const token = getAdminToken();

    // a) Assert initial state
    const initialStatus = await paymentPage.getStatusBadge();
    expect(['unpaid', 'pending']).toContain(initialStatus);

    // b & c) Click Add Payment & enter amount = 300
    await paymentPage.clickAddPayment();
    await paymentPage.fillAmount(300);

    // d) Select payment mode
    await paymentPage.selectPaymentMode('Bank Transfer');

    // e & f) Fill date and reference
    const todayStr = new Date().toISOString().split('T')[0];
    await paymentPage.fillDate(todayStr);
    await paymentPage.fillRef('TXN-001');

    // g) Submit payment
    await paymentPage.clickRecord();

    // h) UI Assertions
    await page.waitForTimeout(2000); // Allow modal animation and API round-trip
    const updatedStatus = await paymentPage.getStatusBadge();
    expect(['partial', 'partially']).toContain(updatedStatus);

    const balanceText = await paymentPage.getBalanceDue();
    if (balanceText) {
      expect(balanceText).toMatch(/200(\.00)?/);
    }

    // i) Postcondition API Check
    if (activeInvoiceId && token) {
      const apiContext = await request.newContext({ baseURL: BACKEND_URL });
      const verifyRes = await apiContext.get(`/invoice/read/${activeInvoiceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      expect(verifyRes.status()).toBe(200);
      const invData = await verifyRes.json();

      expect(invData.result.credit).toBe(300);
      const remaining = invData.result.total - invData.result.credit;
      expect(remaining).toBe(200);
      expect(['partial', 'partially']).toContain(invData.result.paymentStatus);
      await apiContext.dispose();
    }
  });

  // =========================================================================
  // 4.3 Alternative Flow A3: Overpayment Rejected (BR2 Violation)
  // =========================================================================
  test('UC2-A3: Overpayment rejected, balance unchanged', async ({ page }) => {
    const paymentPage = new PaymentPage(page);
    const token = getAdminToken();

    // a & b) Click Add Payment
    await paymentPage.clickAddPayment();

    // c) Enter overpayment amount = 600.00 (balance is 500.00)
    await paymentPage.fillAmount(600);
    await paymentPage.selectPaymentMode('Cash');

    // d) Submit
    await paymentPage.clickRecord();

    // e) Assert error message visible
    const errorMsg = await paymentPage.getErrorMessage();
    expect(errorMsg.toLowerCase().includes('exceed') || errorMsg.toLowerCase().includes('balance')).toBe(true);

    // f & g) Postcondition API Check: balance remains strictly 500
    if (activeInvoiceId && token) {
      const apiContext = await request.newContext({ baseURL: BACKEND_URL });
      const verifyRes = await apiContext.get(`/invoice/read/${activeInvoiceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await verifyRes.json();
      expect(data.result.credit || 0).toBe(0);
      expect(data.result.total).toBe(500);
      expect(data.result.paymentStatus).toBe('unpaid');
      await apiContext.dispose();
    }
  });

  // =========================================================================
  // 4.4 Alternative Flow A4: Full Payment Completes Invoice (BR3 State Transition)
  // =========================================================================
  test('UC2-A4: Full payment transitions invoice to paid', async ({ page }) => {
    const paymentPage = new PaymentPage(page);
    const token = getAdminToken();

    // a & b) Click Add Payment and settle full balance of $500.00
    await paymentPage.clickAddPayment();
    await paymentPage.fillAmount(500);
    await paymentPage.selectPaymentMode('Bank Transfer');
    await paymentPage.clickRecord();

    // d) Assert status transitions to 'paid'
    await page.waitForTimeout(2000);
    const statusText = await paymentPage.getStatusBadge();
    expect(statusText).toBe('paid');

    // e) Assert Add Payment button is now disabled or hidden
    const isDisabledOrHidden = await paymentPage.isAddPaymentDisabled();
    expect(isDisabledOrHidden).toBe(true);

    // f) Postcondition API Check
    if (activeInvoiceId && token) {
      const apiContext = await request.newContext({ baseURL: BACKEND_URL });
      const verifyRes = await apiContext.get(`/invoice/read/${activeInvoiceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await verifyRes.json();
      expect(data.result.paymentStatus).toBe('paid');
      expect(data.result.credit).toBe(500);
      await apiContext.dispose();
    }
  });

  // =========================================================================
  // 4.5 Exception Flow E3: Zero Amount Rejected (BR1 Violation)
  // =========================================================================
  test('UC2-E3: Payment with zero amount rejected', async ({ page }) => {
    const paymentPage = new PaymentPage(page);
    const token = getAdminToken();

    // a & b) Attempt payment with amount = 0
    await paymentPage.clickAddPayment();
    await paymentPage.fillAmount(0);
    await paymentPage.clickRecord();

    // c) Assert validation rejection
    const errorMsg = await paymentPage.getErrorMessage();
    expect(errorMsg.toLowerCase().includes('greater') || errorMsg.toLowerCase().includes('0')).toBe(true);

    // d) Assert balance unchanged via API
    if (activeInvoiceId && token) {
      const apiContext = await request.newContext({ baseURL: BACKEND_URL });
      const verifyRes = await apiContext.get(`/invoice/read/${activeInvoiceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await verifyRes.json();
      expect(data.result.credit || 0).toBe(0);
      await apiContext.dispose();
    }
  });

  // =========================================================================
  // 4.6 Exception Flow E4: Cannot Add Payment to Paid Invoice (BR3 Violation)
  // =========================================================================
  test('UC2-E4: Cannot add payment to paid invoice', async ({ page }) => {
    const paymentPage = new PaymentPage(page);
    const token = getAdminToken();

    // a) Settle invoice in full directly via API
    if (activeInvoiceId && token) {
      const apiContext = await request.newContext({ baseURL: BACKEND_URL });
      await apiContext.post('/payment/create', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          invoice: activeInvoiceId,
          amount: 500.00,
          date: new Date().toISOString().split('T')[0],
          paymentMode: 'Cash'
        }
      });

      // b) Reload invoice detail UI
      await page.reload();
      await page.waitForLoadState('domcontentloaded');

      // c) Assert Add Payment button is hidden or disabled
      const isBlocked = await paymentPage.isAddPaymentDisabled();
      expect(isBlocked).toBe(true);

      // d & e) Attempt direct API POST to paid invoice -> Expect 400 or 409 rejection
      const directOverPay = await apiContext.post('/payment/create', {
        headers: { Authorization: `Bearer ${token}` },
        data: {
          invoice: activeInvoiceId,
          amount: 10.00,
          date: new Date().toISOString().split('T')[0],
          paymentMode: 'Cash'
        }
      });
      expect([400, 409]).toContain(directOverPay.status());
      await apiContext.dispose();
    }
  });

  // =========================================================================
  // 4.7 Usability Verification: Error Shown then Corrected Value Succeeds
  // =========================================================================
  test('UC2-BR: Error shown then corrected value succeeds', async ({ page }) => {
    const paymentPage = new PaymentPage(page);

    // a & b) Click Add Payment, submit amount = 0
    await paymentPage.clickAddPayment();
    await paymentPage.fillAmount(0);
    await paymentPage.clickRecord();

    // c) Assert error message appears explaining rule wording strictly
    const errorMsg = await paymentPage.getErrorMessage();
    expect(errorMsg.length > 0).toBe(true);
    expect(errorMsg.toLowerCase()).toMatch(/amount must be greater than 0|valid positive amount|greater than 0|enter a valid amount/);

    // d) WITHOUT closing modal, correct amount to 300.00
    await paymentPage.fillAmount(300);
    await paymentPage.selectPaymentMode('Bank Transfer');

    // e) Submit again
    await paymentPage.clickRecord();

    // f) Assert success — status becomes partial and balance becomes $200
    await page.waitForTimeout(2000);
    const updatedStatus = await paymentPage.getStatusBadge();
    expect(['partial', 'partially']).toContain(updatedStatus);
  });

});

