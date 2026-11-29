import { request } from '@playwright/test';
import { getAdminToken, getTestData } from './auth.helper';

/**
 * Teardown Utility: Purges test invoices and linked payment documents created during E2E sessions.
 * Run standalone: npx ts-node tests/team/e2e/helpers/cleanup.ts
 */
async function cleanupTestData() {
  const BACKEND_URL = 'http://localhost:8888/api';
  const token = getAdminToken();
  const { clientId, clientName } = getTestData();

  if (!token) {
    console.error('[FATAL] Admin token not found in tests/team/e2e/.auth/admin.json. Run global setup first.');
    process.exit(1);
  }

  const apiContext = await request.newContext({
    baseURL: BACKEND_URL,
    extraHTTPHeaders: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  try {
    console.log(`[INFO] Querying test invoices for client: "${clientName}" (${clientId})...`);
    const invoiceListRes = await apiContext.get('/invoice/list?items=100');
    
    let deletedInvoicesCount = 0;
    let deletedPaymentsCount = 0;

    if (invoiceListRes.status() === 200) {
      const invoiceData = await invoiceListRes.json();
      const allInvoices = invoiceData.result || [];
      const testInvoices = allInvoices.filter((inv: any) => 
        inv.client === clientId || inv.client?._id === clientId || inv.notes?.includes('E2E')
      );

      console.log(`[INFO] Found ${testInvoices.length} matching test invoices to purge.`);

      for (const inv of testInvoices) {
        // Find and delete linked payments first
        const paymentListRes = await apiContext.get(`/payment/list?invoice=${inv._id}`);
        if (paymentListRes.status() === 200) {
          const payData = await paymentListRes.json();
          for (const pay of (payData.result || [])) {
            await apiContext.delete(`/payment/delete/${pay._id}`);
            deletedPaymentsCount++;
          }
        }

        // Delete the parent invoice document
        const delRes = await apiContext.delete(`/invoice/delete/${inv._id}`);
        if (delRes.status() === 200) {
          deletedInvoicesCount++;
        }
      }
    }

    console.log(`Cleanup complete: deleted ${deletedInvoicesCount} invoices, ${deletedPaymentsCount} payments`);
  } catch (err) {
    console.error('Cleanup operation encountered an error:', err);
  } finally {
    await apiContext.dispose();
  }
}

if (require.main === module) {
  cleanupTestData();
}

export { cleanupTestData };

