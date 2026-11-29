import { test, expect, request } from '@playwright/test';

/**
 * Access Control & Role-Based Authorization Security Test Suite
 * Test IDs: TEST SC-01 through SC-08
 * Target: IDURAR ERP/CRM Invoice & Payment Endpoints
 */

const BASE_URL = process.env.BACKEND_URL || 'http://localhost:8888/api';
const ADMIN_CREDENTIALS = {
  email: process.env.ADMIN_EMAIL || 'admin@demo.com',
  password: process.env.ADMIN_PASSWORD || 'admin123',
};
const VIEWER_CREDENTIALS = {
  email: process.env.VIEWER_EMAIL || 'viewer@test.com',
  password: process.env.VIEWER_PASSWORD || 'viewer123',
};

test.describe('Role-Based Access Control (RBAC) & Security Policy Tests', () => {
  let adminToken: string;
  let viewerToken: string;
  let sharedClientId: string;
  let testInvoiceId: string;

  test.beforeAll(async () => {
    const apiContext = await request.newContext();

    // 1. Authenticate Admin
    const adminLoginRes = await apiContext.post(`${BASE_URL}/login`, {
      data: ADMIN_CREDENTIALS,
    });
    expect(adminLoginRes.status(), 'Admin login failed').toBe(200);
    const adminBody = await adminLoginRes.json();
    adminToken = adminBody.result?.token || adminBody.token;

    // 2. Authenticate Viewer
    const viewerLoginRes = await apiContext.post(`${BASE_URL}/login`, {
      data: VIEWER_CREDENTIALS,
    });
    expect(viewerLoginRes.status(), 'Viewer login failed').toBe(200);
    const viewerBody = await viewerLoginRes.json();
    viewerToken = viewerBody.result?.token || viewerBody.token;

    // 3. Obtain or Seed a valid Client ID for tests
    const clientRes = await apiContext.get(`${BASE_URL}/client/list`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (clientRes.ok()) {
      const clientData = await clientRes.json();
      const clients = clientData.result || [];
      if (clients.length > 0) {
        sharedClientId = clients[0]._id;
      }
    }
    if (!sharedClientId) {
      // Create seed client if list is empty
      const createClientRes = await apiContext.post(`${BASE_URL}/client/create`, {
        headers: { Authorization: `Bearer ${adminToken}` },
        data: {
          name: 'RBAC Security Client Ltd',
          company: 'Acme Test Corp',
          email: 'rbac.security@example.com',
          phone: '+1-555-0199',
        },
      });
      const createClientBody = await createClientRes.json();
      sharedClientId = createClientBody.result?._id || '650c1f1e1c9d440000a1b2c3';
    }

    // 4. Pre-create an invoice for Payment and Deletion tests
    const preInvoiceRes = await apiContext.post(`${BASE_URL}/invoice/create`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        client: sharedClientId,
        currency: 'USD',
        date: new Date().toISOString(),
        due_date: new Date(Date.now() + 864000000).toISOString(),
        items: [
          { itemName: 'Security Audit Work', qty: 2, price: 500, total: 1000 },
        ],
        subtotal: 1000,
        tax: 0,
        total: 1000,
      },
    });
    const preInvoiceData = await preInvoiceRes.json();
    testInvoiceId = preInvoiceData.result?._id;
  });

  // TEST SC-01: Admin creates invoice -> 200/201 OK
  test('SC-01: Sales Manager (Admin) can create an invoice', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/invoice/create`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      data: {
        client: sharedClientId,
        currency: 'USD',
        date: new Date().toISOString(),
        due_date: new Date(Date.now() + 864000000).toISOString(),
        items: [
          { itemName: 'Penetration Testing Service', qty: 1, price: 1200, total: 1200 },
        ],
        subtotal: 1200,
        tax: 0,
        total: 1200,
      },
    });

    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.result).toBeDefined();
    expect(body.result.status).toBe('unpaid');
    expect(body.result.total).toBe(1200);
  });

  // TEST SC-02: Viewer creates invoice -> 403 Forbidden
  test('SC-02: Read-Only Viewer cannot create an invoice (403 Forbidden)', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/invoice/create`, {
      headers: {
        Authorization: `Bearer ${viewerToken}`,
        'Content-Type': 'application/json',
      },
      data: {
        client: sharedClientId,
        currency: 'USD',
        date: new Date().toISOString(),
        due_date: new Date(Date.now() + 864000000).toISOString(),
        items: [
          { itemName: 'Unauthorized Service Call', qty: 1, price: 999, total: 999 },
        ],
        total: 999,
      },
    });

    expect([401, 403]).toContain(res.status());
    const body = await res.json();
    expect(body.success).toBeFalsy();
  });

  // TEST SC-03: Unauthenticated creates invoice -> 401 Unauthorized
  test('SC-03: Unauthenticated request cannot create an invoice (401 Unauthorized)', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/invoice/create`, {
      headers: {
        'Content-Type': 'application/json',
      },
      data: {
        client: sharedClientId,
        currency: 'USD',
        date: new Date().toISOString(),
        due_date: new Date(Date.now() + 864000000).toISOString(),
        items: [
          { itemName: 'Anonymous Injection Attempt', qty: 1, price: 50, total: 50 },
        ],
        total: 50,
      },
    });

    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.success).toBeFalsy();
  });

  // TEST SC-04: Invalid / Malformed token creates invoice -> 401 Unauthorized
  test('SC-04: Request with corrupted token cannot create invoice (401 Unauthorized)', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/invoice/create`, {
      headers: {
        Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.INVALID_PAYLOAD_SIGNATURE',
        'Content-Type': 'application/json',
      },
      data: {
        client: sharedClientId,
        currency: 'USD',
        items: [{ itemName: 'Forged JWT Call', qty: 1, price: 100, total: 100 }],
        total: 100,
      },
    });

    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.success).toBeFalsy();
  });

  // TEST SC-05: Admin records payment -> 200/201 OK
  test('SC-05: Sales Manager (Admin) can record payment against invoice', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/payment/create`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      data: {
        invoice: testInvoiceId,
        amount: 300,
        date: new Date().toISOString(),
        paymentMode: 'Bank Transfer',
        ref: 'TRX-SEC-001',
      },
    });

    expect([200, 201]).toContain(res.status());
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.result.amount).toBe(300);
  });

  // TEST SC-06: Viewer records payment -> 403 Forbidden
  test('SC-06: Read-Only Viewer cannot record payment (403 Forbidden)', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/payment/create`, {
      headers: {
        Authorization: `Bearer ${viewerToken}`,
        'Content-Type': 'application/json',
      },
      data: {
        invoice: testInvoiceId,
        amount: 100,
        date: new Date().toISOString(),
        paymentMode: 'Cash',
      },
    });

    expect([401, 403]).toContain(res.status());
    const body = await res.json();
    expect(body.success).toBeFalsy();
  });

  // TEST SC-07: Admin deletes invoice -> 200 OK
  test('SC-07: Admin can delete an existing invoice', async ({ request }) => {
    // Create dedicated invoice to delete
    const createRes = await request.post(`${BASE_URL}/invoice/create`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        client: sharedClientId,
        currency: 'USD',
        items: [{ itemName: 'Disposable Item', qty: 1, price: 10, total: 10 }],
        total: 10,
      },
    });
    const created = await createRes.json();
    const invoiceToDelete = created.result._id;

    const delRes = await request.delete(`${BASE_URL}/invoice/delete/${invoiceToDelete}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    expect([200, 204]).toContain(delRes.status());
    const delBody = await delRes.json();
    expect(delBody.success).toBe(true);
  });

  // TEST SC-08: Viewer deletes invoice -> 403 Forbidden
  test('SC-08: Viewer cannot delete an invoice (403 Forbidden)', async ({ request }) => {
    const delRes = await request.delete(`${BASE_URL}/invoice/delete/${testInvoiceId}`, {
      headers: { Authorization: `Bearer ${viewerToken}` },
    });

    expect([401, 403]).toContain(delRes.status());
    const body = await delRes.json();
    expect(body.success).toBeFalsy();
  });
});

