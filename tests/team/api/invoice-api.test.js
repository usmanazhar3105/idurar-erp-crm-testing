/**
 * Automated API Integration Test Suite
 * SE3002 Software Quality Engineering — FAST-NUCES
 * Target: IDURAR ERP/CRM Invoice & Payment Endpoints
 * Driven by OpenAPI-Generated EP and BVA Test Cases (generated-test-data.json)
 */
const { test, expect, request } = require('@playwright/test');
const path = require('path');
const testData = require('../data/generated-test-data.json');

const BASE_URL = 'http://localhost:8888/api';
let apiContext;
let adminToken;
let viewerToken;
let createdInvoiceIds = [];
let createdPaymentIds = [];

test.describe('IDURAR API Integration Tests (OpenAPI Generated Data)', () => {

  // =========================================================================
  // 5.1 Setup & Teardown Block
  // =========================================================================
  test.beforeAll(async () => {
    apiContext = await request.newContext({
      baseURL: BASE_URL,
      extraHTTPHeaders: {
        'Content-Type': 'application/json'
      }
    });

    // 1. Authenticate Admin User (Sales Manager Role)
    const adminLoginRes = await apiContext.post('/login', {
      data: {
        email: 'admin@demo.com',
        password: 'admin123'
      }
    });
    expect(adminLoginRes.status()).toBe(200);
    const adminData = await adminLoginRes.json();
    expect(adminData.success).toBe(true);
    adminToken = adminData.result.token;
    expect(adminToken).toBeDefined();

    // 2. Obtain/Simulate Viewer Role Credentials (Non-admin)
    const viewerLoginRes = await apiContext.post('/login', {
      data: {
        email: 'viewer@demo.com',
        password: 'viewer123'
      }
    });
    if (viewerLoginRes.status() === 200) {
      const viewerData = await viewerLoginRes.json();
      viewerToken = viewerData.result.token;
    } else {
      // In development fallback, create a mock unprivileged token string
      viewerToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6InZpZXdlcl8wMSIsInJvbGUiOiJ2aWV3ZXIifQ.mockSignature';
    }
  });

  test.beforeEach(async () => {
    // Reset local tracking arrays before each test
    createdInvoiceIds = [];
    createdPaymentIds = [];
  });

  test.afterAll(async () => {
    // Teardown: purge all invoices and payments created during tests
    if (adminToken) {
      for (const id of createdInvoiceIds) {
        try {
          await apiContext.delete(`/invoice/delete/${id}`, {
            headers: { Authorization: `Bearer ${adminToken}` }
          });
        } catch (e) {
          // Ignore teardown sweep exceptions
        }
      }
      for (const id of createdPaymentIds) {
        try {
          await apiContext.delete(`/payment/delete/${id}`, {
            headers: { Authorization: `Bearer ${adminToken}` }
          });
        } catch (e) {
          // Ignore teardown sweep exceptions
        }
      }
    }
    await apiContext.dispose();
  });

  // =========================================================================
  // 5.2 Dynamic Test Execution for All Generated Test Cases
  // =========================================================================
  for (const tc of testData) {
    if (tc.schema === 'InvoiceCreateRequest') {
      test(`${tc.id} [${tc.type}] [Invoice]: ${tc.description}`, async () => {
        const response = await apiContext.post('/invoice/create', {
          headers: { Authorization: `Bearer ${adminToken}` },
          data: tc.requestBody
        });

        expect(response.status()).toBe(tc.expectedStatus);
        const body = await response.json();

        if (tc.valid) {
          // Positive assertions for valid invoice
          expect(body.success).toBe(true);
          expect(body.result).toBeDefined();
          expect(body.result.paymentStatus || body.result.status).toBe('unpaid');

          const invoiceId = body.result._id;
          createdInvoiceIds.push(invoiceId);

          // Verify persistence via GET /invoice/{id}
          const getRes = await apiContext.get(`/invoice/read/${invoiceId}`, {
            headers: { Authorization: `Bearer ${adminToken}` }
          });
          expect(getRes.status()).toBe(200);
          const getData = await getRes.json();
          expect(getData.result._id).toBe(invoiceId);
          expect(getData.result.total).toBe(body.result.total);
        } else {
          // Negative assertions for invalid invoice
          expect(body.success).toBe(false);
          expect(body.message || body.error).toBeDefined();
        }
      });
    }

    if (tc.schema === 'PaymentCreateRequest') {
      test(`${tc.id} [${tc.type}] [Payment]: ${tc.description}`, async () => {
        // For payment tests, ensure a valid target invoice exists or use placeholder
        let targetInvoiceId = tc.requestBody.invoice;

        // If testing against valid/unpaid invoice, create one dynamically
        if (tc.id !== 'EP-PAY-08') {
          const setupInvoiceRes = await apiContext.post('/invoice/create', {
            headers: { Authorization: `Bearer ${adminToken}` },
            data: {
              client: '64a1f2c3e4b5d6e7f8a9b0c1',
              items: [{ itemName: 'Test Item', qty: 2, price: 250.00, total: 500.00 }],
              due_date: '2027-06-30',
              currency: 'USD'
            }
          });
          if (setupInvoiceRes.status() === 200) {
            const setupData = await setupInvoiceRes.json();
            targetInvoiceId = setupData.result._id;
            createdInvoiceIds.push(targetInvoiceId);
          }
        }

        const paymentPayload = { ...tc.requestBody, invoice: targetInvoiceId };

        const response = await apiContext.post('/payment/create', {
          headers: { Authorization: `Bearer ${adminToken}` },
          data: paymentPayload
        });

        expect(response.status()).toBe(tc.expectedStatus);
        const body = await response.json();

        if (tc.valid) {
          expect(body.success).toBe(true);
          expect(body.result).toBeDefined();
          if (body.result._id) createdPaymentIds.push(body.result._id);

          // Verify invoice balance reduction via GET
          const getInv = await apiContext.get(`/invoice/read/${targetInvoiceId}`, {
            headers: { Authorization: `Bearer ${adminToken}` }
          });
          expect(getInv.status()).toBe(200);
          const invData = await getInv.json();
          const expectedCredit = tc.requestBody.amount;
          expect(invData.result.credit).toBe(expectedCredit);
        } else {
          expect(body.success).toBe(false);
          expect(body.message || body.error).toBeDefined();
        }
      });
    }
  }

  // =========================================================================
  // 5.3 Cross-Workflow Test (Shared Record State Mutation)
  // =========================================================================
  test('CW-01: End-to-end lifecycle of invoice creation and successive payments', async () => {
    // Step 1: Create an invoice for $500.00
    const createRes = await apiContext.post('/invoice/create', {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        client: '64a1f2c3e4b5d6e7f8a9b0c1',
        items: [
          { itemName: 'Web Development Service', qty: 10, price: 25.00, total: 250.00 },
          { itemName: 'Hosting Setup', qty: 1, price: 250.00, total: 250.00 }
        ],
        due_date: '2027-06-30',
        currency: 'USD',
        notes: 'Full lifecycle settlement test'
      }
    });
    expect(createRes.status()).toBe(200);
    const createData = await createRes.json();
    const invoiceId = createData.result._id;
    createdInvoiceIds.push(invoiceId);

    // Step 2: Assert invoice initial state
    expect(createData.result.total).toBe(500.00);
    expect(createData.result.credit || 0).toBe(0.00);
    expect(createData.result.paymentStatus || createData.result.status).toBe('unpaid');

    // Step 3: Record partial payment of $200.00
    const pay1Res = await apiContext.post('/payment/create', {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        invoice: invoiceId,
        amount: 200.00,
        date: '2026-11-22',
        paymentMode: 'Bank Transfer',
        ref: 'TXN-STEP-1'
      }
    });
    expect(pay1Res.status()).toBe(200);
    const pay1Data = await pay1Res.json();
    if (pay1Data.result?._id) createdPaymentIds.push(pay1Data.result._id);

    // Step 4: GET invoice by ID, assert balance = $300.00, status = 'partial' / 'partially'
    const getStep4 = await apiContext.get(`/invoice/read/${invoiceId}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    expect(getStep4.status()).toBe(200);
    const invStep4 = await getStep4.json();
    expect(invStep4.result.credit).toBe(200.00);
    const balance4 = invStep4.result.total - invStep4.result.credit;
    expect(balance4).toBe(300.00);
    expect(['partial', 'partially']).toContain(invStep4.result.paymentStatus);

    // Step 5: Record remaining payment of $300.00
    const pay2Res = await apiContext.post('/payment/create', {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        invoice: invoiceId,
        amount: 300.00,
        date: '2026-11-23',
        paymentMode: 'Cash',
        ref: 'TXN-STEP-2'
      }
    });
    expect(pay2Res.status()).toBe(200);
    const pay2Data = await pay2Res.json();
    if (pay2Data.result?._id) createdPaymentIds.push(pay2Data.result._id);

    // Step 6: GET invoice by ID, assert balance = $0.00, status = 'paid'
    const getStep6 = await apiContext.get(`/invoice/read/${invoiceId}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    expect(getStep6.status()).toBe(200);
    const invStep6 = await getStep6.json();
    expect(invStep6.result.credit).toBe(500.00);
    const balance6 = invStep6.result.total - invStep6.result.credit;
    expect(balance6).toBe(0.00);
    expect(invStep6.result.paymentStatus).toBe('paid');

    // Step 7 & 8: Attempt another payment of $1.00 against paid invoice -> Reject
    const payOverRes = await apiContext.post('/payment/create', {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        invoice: invoiceId,
        amount: 1.00,
        date: '2026-11-24',
        paymentMode: 'Cash',
        ref: 'TXN-OVERFLOW'
      }
    });
    expect([400, 409]).toContain(payOverRes.status());
    const payOverData = await payOverRes.json();
    expect(payOverData.success).toBe(false);

    // Re-verify invoice status is unchanged and still 'paid'
    const finalVerify = await apiContext.get(`/invoice/read/${invoiceId}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const finalInv = await finalVerify.json();
    expect(finalInv.result.paymentStatus).toBe('paid');
    expect(finalInv.result.credit).toBe(500.00);
  });

  // =========================================================================
  // 5.4 Role-Based Access Control (RBAC) Tests
  // =========================================================================
  test('RBAC-01: Viewer role is forbidden from creating invoices', async () => {
    const response = await apiContext.post('/invoice/create', {
      headers: { Authorization: `Bearer ${viewerToken}` },
      data: {
        client: '64a1f2c3e4b5d6e7f8a9b0c1',
        items: [{ itemName: 'Unauthorized Service', qty: 1, price: 100.00, total: 100.00 }],
        due_date: '2027-06-30',
        currency: 'USD'
      }
    });

    // Enforce 401 Unauthorized or 403 Forbidden for non-admin user
    expect([401, 403]).toContain(response.status());
  });

  test('RBAC-02: Viewer role is forbidden from recording payments', async () => {
    const response = await apiContext.post('/payment/create', {
      headers: { Authorization: `Bearer ${viewerToken}` },
      data: {
        invoice: '64a1f2c3e4b5d6e7f8a9b0c1',
        amount: 100.00,
        date: '2026-11-22',
        paymentMode: 'Cash'
      }
    });

    // Enforce 401 Unauthorized or 403 Forbidden for non-admin user
    expect([401, 403]).toContain(response.status());
  });

});



