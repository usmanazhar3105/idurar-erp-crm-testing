import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';

/**
 * k6 Performance & Load Test Suite for IDURAR ERP/CRM
 * Target Endpoint: POST /api/payment/create (Workflow 2)
 *
 * Pre-Test Quality Targets:
 * - 95th Percentile Latency (p95) <= 500ms
 * - Request Failure Rate (HTTP 4xx/5xx) < 1%
 *
 * Scenarios:
 * 1. Single User Baseline: 1 VU for 60 seconds
 * 2. Multi-User Stress: 5 Concurrent VUs for 60 seconds
 */

// Custom Metrics
const paymentLatency = new Trend('payment_response_time', true);
const successfulPayments = new Counter('successful_payments');
const failedPayments = new Counter('failed_payments');
const errorRate = new Rate('payment_error_rate');

export const options = {
  scenarios: {
    // Scenario 1: Baseline Single User Performance (Run sequentially or isolated)
    single_user: {
      executor: 'constant-vus',
      vus: 1,
      duration: '60s',
      startTime: '0s',
      tags: { scenario: 'single_user' },
    },
    // Scenario 2: Concurrent Multi-User Load
    five_users: {
      executor: 'constant-vus',
      vus: 5,
      duration: '60s',
      startTime: '65s', // Starts after single-user baseline + 5s cooldown
      tags: { scenario: 'five_users' },
    },
  },
  thresholds: {
    // Quality Gate 1: 95% of all requests must complete within 500ms
    http_req_duration: ['p(95)<500'],
    // Quality Gate 2: Overall request failure rate must be strictly under 1%
    http_req_failed: ['rate<0.01'],
    payment_error_rate: ['rate<0.01'],
    // Scenario specific thresholds
    'http_req_duration{scenario:single_user}': ['p(95)<400'],
    'http_req_duration{scenario:five_users}': ['p(95)<500'],
  },
};

const BASE_URL = __ENV.BACKEND_URL || 'http://localhost:8888/api';
const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || 'admin@demo.com';
const ADMIN_PASSWORD = __ENV.ADMIN_PASSWORD || 'admin123';

/**
 * Setup Phase: Authenticate once and seed an invoice pool for VU transactions
 */
export function setup() {
  console.log(`[SETUP] Authenticating with ${BASE_URL}/login...`);
  const loginRes = http.post(
    `${BASE_URL}/login`,
    JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
    { headers: { 'Content-Type': 'application/json' } }
  );

  if (loginRes.status !== 200) {
    throw new Error(`Authentication failed during k6 setup. Status: ${loginRes.status}`);
  }

  const loginData = loginRes.json();
  const token = loginData.result ? loginData.result.token : loginData.token;

  // Retrieve client list or seed client
  const clientRes = http.get(`${BASE_URL}/client/list`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  let clientId = '650c1f1e1c9d440000a1b2c3';
  if (clientRes.status === 200) {
    const clients = clientRes.json().result || [];
    if (clients.length > 0) {
      clientId = clients[0]._id;
    }
  }

  // Pre-seed an invoice with high balance to accept multiple payment iterations
  const invoiceRes = http.post(
    `${BASE_URL}/invoice/create`,
    JSON.stringify({
      client: clientId,
      currency: 'USD',
      date: new Date().toISOString(),
      due_date: new Date(Date.now() + 864000000).toISOString(),
      items: [
        { itemName: 'Load Test High Value Consulting', qty: 100, price: 1000, total: 100000 },
      ],
      subtotal: 100000,
      tax: 0,
      total: 100000,
    }),
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  );

  const invoiceData = invoiceRes.json();
  const invoiceId = invoiceData.result ? invoiceData.result._id : null;

  console.log(`[SETUP] Pre-seeded target invoice ID: ${invoiceId}`);
  return { token, invoiceId };
}

/**
 * Main VU Execution Function: Simulates payment processing
 */
export default function (data) {
  const { token, invoiceId } = data;

  const paymentPayload = JSON.stringify({
    invoice: invoiceId,
    amount: 10.0,
    date: new Date().toISOString(),
    paymentMode: 'Credit Card',
    ref: `K6-LOAD-TX-${__VU}-${__ITER}-${Date.now()}`,
  });

  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    tags: { name: 'RecordPayment' },
  };

  const startTime = Date.now();
  const res = http.post(`${BASE_URL}/payment/create`, paymentPayload, params);
  const duration = Date.now() - startTime;

  paymentLatency.add(duration);

  const isSuccess = check(res, {
    'status is 200 or 201': (r) => r.status === 200 || r.status === 201,
    'payment result has valid id': (r) => {
      try {
        const body = r.json();
        return body && body.success === true;
      } catch (e) {
        return false;
      }
    },
    'latency <= 500ms': (r) => r.timings.duration <= 500,
  });

  if (isSuccess) {
    successfulPayments.add(1);
    errorRate.add(0);
  } else {
    failedPayments.add(1);
    errorRate.add(1);
  }

  // Realistic human / network pause between 1.0s and 2.0s
  sleep(1.0 + Math.random() * 0.5);
}

/**
 * Teardown Phase: Report final transaction metrics
 */
export function teardown(data) {
  console.log('[TEARDOWN] Load test completed.');
  console.log(`[TEARDOWN] Tested against Invoice ID: ${data.invoiceId}`);
}

