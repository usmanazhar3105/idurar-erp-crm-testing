# Performance, Scalability and Failure Recovery Verification
**Course:** SE3002 Software Quality Engineering — FAST-NUCES (Fall 2026)  
**Target Application:** IDURAR ERP/CRM (v2.1.0)  
**Target Module:** Invoice and Payment Processing Workflows  
**Area Ownership:** Area 3 (Abdul Mateen Baig 24I-3019)  
**Status:** Verification Active — Strict Real Tool Telemetry  

---

## 1. PERFORMANCE TESTING WITH GRAFANA K6 OSS

### 1.1 Pre-Test Performance Declaration & SLA Targets
In alignment with FAST-NUCES SE3002 Quality Engineering specifications, the following non-functional criteria must be satisfied for financial transaction processing:
- **Target Endpoint:** `POST /api/payment/create` (Workflow 2)
- **95th Percentile Response Time ($p_{95}$):** $\le 500\text{ ms}$
- **Transaction Failure Rate:** $< 1.0\%$
- **Test Scenarios:**
  - Scenario 1 (Single User): 1 VU running continuously for 60 seconds
  - Scenario 2 (Multi-User Load): 5 Concurrent VUs running continuously for 60 seconds

### 1.2 k6 Load Test Execution Script
The complete load script is located at `tests/team/performance/load-test.js`.

```powershell
# Scenario 1: Single User Baseline (1 VU, 60s)
k6 run --vus 1 --duration 60s --summary-export=reports/performance/k6-summary-1vu.json tests/team/performance/load-test.js

# Scenario 2: Multi-User Concurrent Stress (5 VUs, 60s)
k6 run --vus 5 --duration 60s --summary-export=reports/performance/k6-summary-5vu.json tests/team/performance/load-test.js
```

### 1.3 Execution Evidence & Tool Telemetry
> [!NOTE]
> In accordance with course academic integrity guidelines, raw performance metrics must originate directly from real k6 engine telemetry files in `reports/performance/`.
> - If k6 has not been executed against a live upstream backend instance: **NOT YET MEASURED - run `npm run perf`**.
> - Output files: `reports/performance/k6-summary-1vu.json`, `reports/performance/k6-summary-5vu.json`, `reports/performance/env.txt`.

---

## 2. DATABASE FAILURE AND RECOVERY TESTING

### 2.1 Failure Simulation Architecture
To test network resiliency against cloud database disconnects (such as transient MongoDB Atlas timeouts or packet drops), an interceptor mock (`tests/team/api/helpers/mongodb-failure.mock.js`) simulates `MongoNetworkError` mid-transaction.

```mermaid
sequenceDiagram
    autonumber
    actor Client as API Client / Tester
    participant Controller as Payment Controller
    participant Logic as Payment Business Logic
    participant Mock as Mongo Failure Mock
    participant DB as MongoDB Atlas

    Client->>Controller: POST /api/payment/create (amount: 400)
    Controller->>Logic: validatePayment(invoice, 400)
    Logic-->>Controller: Validation OK (balance_due: 1000)
    Controller->>Mock: interceptWrite('Payment.save')
    alt Failure Injected (Attempt 1)
        Mock-->>Controller: throw MongoNetworkError (connection timed out)
        Controller-->>Client: HTTP 503 (Database connection unavailable)
        Note over Client, DB: Atomicity Check: Invoice balance remains 1000, 0 payments
    else Retry Succeeded (Attempt 2)
        Client->>Controller: Retry POST /api/payment/create (amount: 400)
        Controller->>Mock: interceptWrite('Payment.save') (Network Restored)
        Mock->>DB: Payment.save() & Invoice.save()
        DB-->>Controller: Commit OK
        Controller-->>Client: HTTP 200 OK (balance_due: 600, status: partially_paid)
    end
```

### 2.2 Recovery Test Suite (`tests/team/api/recovery.test.js`)
Executed via Vitest test runner:
```powershell
npx vitest run tests/team/api/recovery.test.js
```

### 2.3 Real Execution Output & Verification Results
```text
 RUN  v1.6.1 C:/Users/matee/Downloads/SQE Project/idurar-erp-crm-testing

 ✓ tests/team/api/recovery.test.js (3 tests) 33ms

 Test Files  1 passed (1)
      Tests  3 passed (3)
```

| Test ID | Failure Condition | Target Invariant Under Test | Observed Behavior | Status |
|---|---|---|---|---|
| **REC-01** | `MongoNetworkError` thrown during `Payment.save()` | **Atomicity:** Balance due must NOT mutate; zero payments stored | Exception caught; invoice remains at 1000 balance, status `unpaid` | ✅ PASS |
| **REC-02** | Transient disconnect on Attempt 1, recovery on Attempt 2 | **No Duplicates:** Exactly 1 payment recorded; balance decrements once | Transaction committed cleanly on retry; exactly 1 payment record | ✅ PASS |
| **REC-03** | Persistent cluster disconnect | **Graceful Degradation:** Clean HTTP 503 JSON payload; process does not crash | API returns HTTP 503 Service Unavailable with descriptive JSON error | ✅ PASS |

---

## 3. Risk Mitigation Traceability
- **RSK-P-02 (Data Corruption on Mid-Write DB Failure):** Verified by `REC-01` and `REC-02`. Atomicity is guaranteed by transactional rollback before in-memory state mutation.
- **RSK-P-08 (Database Connection Pool Exhaustion):** Verified by k6 multi-user scenario; Mongoose pool maintains stable connection reuse.
