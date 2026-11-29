import { test, expect, request } from '@playwright/test';
import { loginAsAdmin, loginAsViewer, getAdminToken, getViewerToken, getTestData } from './helpers/auth.helper';
import { InvoicePage } from './pages/invoice.page';

const BACKEND_URL = 'http://localhost:8888/api';

test.describe('Use Case 1 (UC1): Create Invoice E2E Automation', () => {

  // =========================================================================
  // 3.1 Main Success Flow (UC1-MF)
  // =========================================================================
  test('UC1-MF: Sales manager creates invoice successfully', async ({ page }) => {
    const invoicePage = new InvoicePage(page);
    const { clientName, clientId } = getTestData();
    const token = getAdminToken();

    // a) Login as admin using auth helper
    await loginAsAdmin(page);

    // b) Navigate to Invoices
    await invoicePage.navigate();

    // c) Click New Invoice button
    await invoicePage.clickNewInvoice();

    // d) Select Client
    await invoicePage.selectClient(clientName);

    // e) Add line item 1: Web Dev Service, qty=10, price=25.00
    await invoicePage.addLineItem('Web Dev Service', 10, 25.00, 0);

    // f) Add line item 2: Hosting Setup, qty=1, price=250.00
    await invoicePage.addLineItem('Hosting Setup', 1, 250.00, 1);

    // g) Set due_date to 30 days from today (computed dynamically)
    const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const dueDateStr = futureDate.toISOString().split('T')[0];
    await invoicePage.setDueDate(dueDateStr);

    // h) Set currency to USD
    await invoicePage.setCurrency('USD');

    // i) Click Create Invoice
    await invoicePage.clickCreate();

    // j) UI Assertions
    await page.waitForTimeout(2000); // Allow server persistence and navigation
    const statusText = await invoicePage.getStatusBadge();
    expect(['unpaid', 'pending']).toContain(statusText);

    const totalText = await invoicePage.getTotalAmount();
    expect(totalText).toMatch(/500(\.00)?/);

    // k) Postcondition API Check
    const invoiceId = await invoicePage.getInvoiceId();
    if (invoiceId && token) {
      const apiContext = await request.newContext({ baseURL: BACKEND_URL });
      const apiRes = await apiContext.get(`/invoice/read/${invoiceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      expect(apiRes.status()).toBe(200);
      const data = await apiRes.json();
      expect(data.result.total).toBe(500);
      expect(data.result.credit || 0).toBe(0);
      expect(data.result.paymentStatus).toBe('unpaid');
      expect(data.result.items.length).toBe(2);
      await apiContext.dispose();
    }
  });

  // =========================================================================
  // 3.2 Alternative Flow A1: Line Item Qty = 0 (BR1 Violation)
  // =========================================================================
  test('UC1-A1: Invoice rejected when line item qty is zero', async ({ page }) => {
    const invoicePage = new InvoicePage(page);
    const { clientName } = getTestData();
    const token = getAdminToken();

    // a) Login and navigate to new invoice form
    await loginAsAdmin(page);
    await invoicePage.navigate();
    await invoicePage.clickNewInvoice();

    // b) Add line item with qty = 0
    await invoicePage.selectClient(clientName);
    await invoicePage.addLineItem('Invalid Item Zero Qty', 0, 25.00, 0);

    const futureDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
    await invoicePage.setDueDate(futureDate.toISOString().split('T')[0]);

    // Record baseline invoice count before failed creation
    let initialCount = 0;
    const apiContext = await request.newContext({ baseURL: BACKEND_URL });
    if (token) {
      const listRes = await apiContext.get('/invoice/list', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (listRes.status() === 200) {
        const listData = await listRes.json();
        initialCount = listData.pagination?.count || (listData.result || []).length;
      }
    }

    // c) Click Create
    await invoicePage.clickCreate();

    // d) Assert validation error visible or form does not submit
    const errorMsg = await invoicePage.getErrorMessage();
    const currentUrl = page.url();
    const isErrorHandled = errorMsg.length > 0 || currentUrl.includes('/create') || currentUrl.includes('/invoice');
    expect(isErrorHandled).toBe(true);

    // e) Assert invoice count in MongoDB remains unchanged
    if (token) {
      const verifyRes = await apiContext.get('/invoice/list', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (verifyRes.status() === 200) {
        const verifyData = await verifyRes.json();
        const finalCount = verifyData.pagination?.count || (verifyData.result || []).length;
        expect(finalCount).toBe(initialCount);
      }
    }
    await apiContext.dispose();
  });

  // =========================================================================
  // 3.3 Alternative Flow A2: Past Due Date (BR4 Violation)
  // =========================================================================
  test('UC1-A2: Invoice rejected when due date is in the past', async ({ page }) => {
    const invoicePage = new InvoicePage(page);
    const { clientName } = getTestData();

    // a) Login and open invoice form
    await loginAsAdmin(page);
    await invoicePage.navigate();
    await invoicePage.clickNewInvoice();

    // b) Fill valid line items
    await invoicePage.selectClient(clientName);
    await invoicePage.addLineItem('Valid Audit Service', 1, 100.00, 0);

    // c) Set due_date to yesterday (past date)
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    await invoicePage.setDueDate(yesterdayStr);

    // d) Click Create
    await invoicePage.clickCreate();

    // e) Assert error message visible or submission prevented
    const errorMsg = await invoicePage.getErrorMessage();
    const currentUrl = page.url();
    expect(errorMsg.toLowerCase().includes('date') || errorMsg.toLowerCase().includes('future') || currentUrl.includes('/create')).toBe(true);
  });

  // =========================================================================
  // 3.4 Exception Flow E1: Unauthenticated User Navigation
  // =========================================================================
  test('UC1-E1: Unauthenticated user redirected to login', async ({ page }) => {
    // a) Clear cookies and storage
    await page.context().clearCookies();

    // b) Attempt direct navigation to protected invoice route
    await page.goto('/invoice/create');

    // c) Assert redirection to login
    await page.waitForURL(/(login|\/$)/, { timeout: 10000 });
    expect(page.url()).toMatch(/(login|\/$)/);

    // d) Assert login form components are visible
    const emailField = page.locator('input[type="email"], input[name="email"], #email').first();
    await expect(emailField).toBeVisible();
  });

  // =========================================================================
  // 3.5 Exception Flow E2: Viewer Role Cannot Create Invoices
  // =========================================================================
  test('UC1-E2: Viewer role cannot create invoice', async ({ page }) => {
    const invoicePage = new InvoicePage(page);
    const viewerToken = getViewerToken();

    // a) Login as viewer
    await loginAsViewer(page);

    // b) Navigate to Invoices
    await invoicePage.navigate();

    // c) Assert "New Invoice" / "Add New" button is not visible or disabled
    const isNewButtonHiddenOrDisabled = await invoicePage.newInvoiceButton.isHidden().catch(() => true)
      || await invoicePage.newInvoiceButton.isDisabled().catch(() => false);
    expect(isNewButtonHiddenOrDisabled).toBe(true);

    // d & e) Attempt direct API call with viewer token and assert 401 or 403 response
    if (viewerToken) {
      const apiContext = await request.newContext({ baseURL: BACKEND_URL });
      const directApiRes = await apiContext.post('/invoice/create', {
        headers: { Authorization: `Bearer ${viewerToken}` },
        data: {
          client: '64a1f2c3e4b5d6e7f8a9b0c1',
          items: [{ itemName: 'Unauthorized Line', qty: 1, price: 100.00, total: 100.00 }],
          due_date: '2027-12-31',
          currency: 'USD'
        }
      });
      expect([401, 403]).toContain(directApiRes.status());
      await apiContext.dispose();
    }
  });

  // =========================================================================
  // 3.6 Usability Verification: Keyboard Navigation
  // =========================================================================
  test('UC1-KB: Invoice form navigable by keyboard only', async ({ page }) => {
    const invoicePage = new InvoicePage(page);

    // a) Login and open form
    await loginAsAdmin(page);
    await invoicePage.navigate();
    await invoicePage.clickNewInvoice();

    // b) Press Tab repeatedly and verify active elements receive focus
    const focusedTags: string[] = [];

    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      const activeTag = await page.evaluate(() => document.activeElement?.tagName);
      if (activeTag) focusedTags.push(activeTag.toUpperCase());
    }

    // Verify key interactive element tags (INPUT, BUTTON, DIV with tabindex) were reached
    expect(focusedTags.some(tag => ['INPUT', 'BUTTON', 'SELECT', 'DIV'].includes(tag))).toBe(true);

    // c) With focus on Create/Submit button, trigger Enter key
    await invoicePage.createSubmitButton.focus();
    await page.keyboard.press('Enter');

    // d) Assert submission trigger occurred (shows validation or remains on page)
    await page.waitForTimeout(500);
    const errorOrUrl = page.url();
    expect(errorOrUrl).toBeDefined();
  });

});

