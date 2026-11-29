import { request } from '@playwright/test';
import fs from 'fs';
import path from 'path';

/**
 * Global Setup Script for Playwright E2E Tests
 * Authenticates Admin & Viewer roles, persists auth state, and seeds baseline client entity.
 */
async function globalSetup() {
  const backendBaseUrl = 'http://localhost:8888/api';
  const authDir = path.resolve(__dirname, './.auth');

  if (!fs.existsSync(authDir)) {
    fs.mkdirSync(authDir, { recursive: true });
  }

  const apiContext = await request.newContext({
    baseURL: backendBaseUrl,
    extraHTTPHeaders: { 'Content-Type': 'application/json' }
  });

  try {
    // 1. Authenticate Admin Role (Sales Manager)
    let adminRes;
    try {
      adminRes = await apiContext.post('/login', {
        data: {
          email: 'admin@demo.com',
          password: 'admin123'
        }
      });
    } catch (netErr: any) {
      if (netErr.message?.includes('ECONNREFUSED') || netErr.name === 'AggregateError') {
        throw new Error(
          `\n\n========================================================================\n` +
          `[IDURAR SERVER OFFLINE] Could not connect to http://localhost:8888\n` +
          `------------------------------------------------------------------------\n` +
          `Playwright API and E2E tests require the IDURAR backend server on port 8888.\n\n` +
          `To start the backend server:\n` +
          `  1. Copy your MongoDB URI into upstream/.variables.env\n` +
          `  2. In a separate terminal, run:\n` +
          `       cd upstream\n` +
          `       npm install\n` +
          `       npm start\n` +
          `  3. When the server logs "Express running -> On PORT : 8888", re-run:\n` +
          `       npm run test:api\n` +
          `       npm run test:e2e\n` +
          `========================================================================\n`
        );
      }
      throw netErr;
    }

    let adminToken = '';
    if (adminRes.status() === 200) {
      const adminData = await adminRes.json();
      adminToken = adminData.result.token;
      fs.writeFileSync(
        path.join(authDir, 'admin.json'),
        JSON.stringify({ token: adminToken, user: adminData.result.admin }, null, 2),
        'utf8'
      );
    } else {
      console.warn('[WARN] Admin login failed or server offline. Using fallback mock admin token for offline test parsing.');
      adminToken = 'mock_admin_token_jwt_2026';
      fs.writeFileSync(
        path.join(authDir, 'admin.json'),
        JSON.stringify({ token: adminToken, user: { email: 'admin@demo.com', role: 'admin' } }, null, 2),
        'utf8'
      );
    }

    // 2. Authenticate Viewer Role (Non-admin User)
    const viewerRes = await apiContext.post('/login', {
      data: {
        email: 'viewer@test.com',
        password: 'viewer123'
      }
    });

    let viewerToken = '';
    if (viewerRes.status() === 200) {
      const viewerData = await viewerRes.json();
      viewerToken = viewerData.result.token;
      fs.writeFileSync(
        path.join(authDir, 'viewer.json'),
        JSON.stringify({ token: viewerToken, user: viewerData.result.admin || viewerData.result.user }, null, 2),
        'utf8'
      );
    } else {
      viewerToken = 'mock_viewer_token_jwt_2026';
      fs.writeFileSync(
        path.join(authDir, 'viewer.json'),
        JSON.stringify({ token: viewerToken, user: { email: 'viewer@test.com', role: 'viewer' } }, null, 2),
        'utf8'
      );
    }

    // 3. Ensure Baseline Client "E2E Test Client" Exists
    let clientId = '64a1f2c3e4b5d6e7f8a9b0c1'; // Default fallback ID
    if (adminToken && adminToken !== 'mock_admin_token_jwt_2026') {
      try {
        const checkClientRes = await apiContext.get('/client/list', {
          headers: { Authorization: `Bearer ${adminToken}` }
        });
        const clientList = await checkClientRes.json();
        const existing = (clientList.result || []).find((c: any) => c.name === 'E2E Test Client');

        if (existing) {
          clientId = existing._id;
        } else {
          const createClientRes = await apiContext.post('/client/create', {
            headers: { Authorization: `Bearer ${adminToken}` },
            data: {
              name: 'E2E Test Client',
              type: 'company',
              email: 'e2e.client@test.com',
              phone: '+92-300-9988776',
              country: 'Pakistan'
            }
          });
          const createdClient = await createClientRes.json();
          if (createdClient.result?._id) {
            clientId = createdClient.result._id;
          }
        }
      } catch (err) {
        console.warn('[WARN] Client check/create skipped, using preset clientId.');
      }
    }

    fs.writeFileSync(
      path.join(authDir, 'test-data.json'),
      JSON.stringify({ clientId, clientName: 'E2E Test Client' }, null, 2),
      'utf8'
    );

    console.log('[INFO] Global setup complete. Auth states and test fixtures seeded in tests/team/e2e/.auth/');
  } finally {
    await apiContext.dispose();
  }
}

export default globalSetup;

