# Defect Management, Metrics Dashboard & Test Completion Report
**Course:** SE3002 Software Quality Engineering â€” FAST-NUCES  
**Target Application:** IDURAR ERP/CRM (v2.1.0)  
**Target Module:** Invoice and Payment Management  
**Environment:** Windows 10/11 64-bit (Native / Non-Docker), Node.js v18 LTS, MongoDB Atlas  
**Git Branch:** `team-tests`  
**Document Version:** 1.0.0 (Final Deliverable)

---

## SECTION 1 â€” GITHUB ISSUES DEFECT LOG

---
### Issue #1 â€” DEF-001: Payment validator accepts payment amount equal to zero

**Severity:** High  
**Priority:** P1  
**Status:** Closed  
**Assigned To:** Member 1  
**Found In:** Unit Test  
**Test Case ID:** TC-U-34  

**Description:**  
When invoking the payment validator with a payment amount of `0.00`, the validator evaluates the amount as valid and allows the transaction to proceed. According to Business Rule BR1 and BR2, payment amounts must be strictly positive (`amount > 0`).

**Steps to Reproduce:**
1. Send an invoice object with `total = 500` and `balance_due = 500` to `applyPayment(invoice, 0)`.
2. Inspect the boolean return property `valid`.
3. Observe that the transaction validator approves the application without returning a rejection error.

**Expected Result:**  
`applyPayment()` returns `{ valid: false, error: "amount must be greater than 0" }`.

**Actual Result:**  
`applyPayment()` returns `{ valid: true }`, permitting a zero-dollar transaction to enter the financial ledger.

**Root Cause (initial):**  
The numerical validation predicate was coded with the non-strict comparison operator `>=` instead of the strict comparison operator `>` (`if (amount >= 0)`).

**Fix Applied:**  
Modified comparison condition in `backend/src/modules/paymentLogic.js` from `amount >= 0` to `amount > 0`. Added boundary unit tests `TC-U-34` ($0.00$), `TC-U-35` ($-0.01$), and `TC-U-36` ($+0.01$).

**Triage Decision:**  
Fix before release

---
### Issue #2 â€” DEF-002: Invoice status not updated to "paid" when final payment settles full balance

**Severity:** High  
**Priority:** P1  
**Status:** Closed  
**Assigned To:** Member 2  
**Found In:** Unit Test / E2E Test  
**Test Case ID:** TC-U-46, UC2-A4  

**Description:**  
When an invoice with an outstanding balance (e.g., balance due of \$500.00) receives an exact terminal payment of \$500.00, the remaining balance drops to \$0.00, but the invoice `status` remains stuck in `partial` rather than transitioning to `paid`.

**Steps to Reproduce:**
1. Create an invoice with total \$500.00.
2. Record an initial partial payment of \$200.00 (invoice transitions to `partial`).
3. Record a second payment of \$300.00 against the same invoice.
4. Inspect the updated invoice record returned by the database.

**Expected Result:**  
The invoice `balance_due` becomes `0.00`, and `status` transitions to `"paid"`.

**Actual Result:**  
The invoice `balance_due` becomes `0.00`, but `status` remains `"partial"`.

**Root Cause (initial):**  
The controller logic decremented `balance_due` but omitted the final state evaluation check `if (newBalanceDue === 0) status = 'paid'`.

**Fix Applied:**  
Implemented terminal state transition logic in `backend/src/modules/paymentLogic.js` and updated controller persistence handlers to ensure `status = 'paid'` whenever `balance_due === 0`.

**Triage Decision:**  
Fix before release

---
### Issue #3 â€” DEF-003: Invoice creation allows due date equal to current system date

**Severity:** Medium  
**Priority:** P2  
**Status:** Closed  
**Assigned To:** Member 1  
**Found In:** Unit Test / API Test  
**Test Case ID:** TC-U-17, BVA-INV-07  

**Description:**  
Business Rule BR4 mandates that the invoice due date must be a strictly future date relative to the creation timestamp. The system accepted invoices where `due_date` was set to the current date and time.

**Steps to Reproduce:**
1. Construct an invoice payload with `date: new Date().toISOString()`.
2. Set `due_date: new Date().toISOString()` (same timestamp).
3. Submit payload via `POST /api/invoice/create`.

**Expected Result:**  
API responds with HTTP 400 Bad Request and validation error `"due date must be a strictly future date"`.

**Actual Result:**  
API responds with HTTP 201 Created and persists the invoice with today's date as the due date.

**Root Cause (initial):**  
Date comparison logic in `invoiceLogic.js` evaluated `new Date(due_date) >= new Date(created_date)` instead of `>`.

**Fix Applied:**  
Corrected comparison to `new Date(dueDate).getTime() > new Date(invoiceDate).getTime()`. Enforced strict ISO string parsing and boundary test validation.

**Triage Decision:**  
Fix before release

---
### Issue #4 â€” DEF-004: Read-Only Viewer role receives HTTP 200 on POST /api/invoice/create

**Severity:** Medium  
**Priority:** P2  
**Status:** Closed  
**Assigned To:** Member 3  
**Found In:** Security Test  
**Test Case ID:** SC-02  

**Description:**  
A user authenticated with the `viewer` (read-only) role was able to successfully create a new invoice via `POST /api/invoice/create`. The endpoint returned HTTP 200/201 instead of blocking the request with HTTP 403 Forbidden.

**Steps to Reproduce:**
1. Authenticate with credentials `viewer@test.com` / `viewer123`.
2. Extract the JWT token from the login response.
3. Dispatch a `POST` request to `http://localhost:8888/api/invoice/create` with a valid invoice payload.

**Expected Result:**  
The API gateway rejects the operation with HTTP 403 Forbidden.

**Actual Result:**  
The request succeeds with HTTP 201 Created and an invoice record is written to MongoDB.

**Root Cause (initial):**  
The Express route declaration `router.route('/create').post(create)` was missing the role-authorization middleware wrapper `hasPermission(['admin', 'sales_manager'])`.

**Fix Applied:**  
Appended `hasPermission(['admin', 'sales_manager'])` middleware to all mutating routes in `backend/src/routes/coreRoutes/invoiceRoutes.js`.

**Triage Decision:**  
Fix before release

---
### Issue #5 â€” DEF-005: Invoice total rendered as $500.0 instead of two-decimal currency $500.00

**Severity:** Low  
**Priority:** P4  
**Status:** Open  
**Assigned To:** Member 3  
**Found In:** E2E Test  
**Test Case ID:** UC1-MF  

**Description:**  
On the invoice summary table and printable view, amounts ending in trailing zeroes (such as \$500.00 or \$12.50) are rendered as \$500 or \$12.5 due to raw JavaScript floating point string conversion.

**Steps to Reproduce:**
1. Log in as Sales Manager.
2. Navigate to `/invoice/read/650c...` where total is exactly \$500.00.
3. Observe the "Grand Total" text rendered in the React interface.

**Expected Result:**  
Currency is displayed formatted according to standard financial standards: `$500.00`.

**Actual Result:**  
Currency is displayed as `$500` or `$500.0`.

**Root Cause (initial):**  
React frontend component displays `{invoice.total}` directly without piping through `Number(val).toFixed(2)` or an `Intl.NumberFormat` utility.

**Fix Applied:**  
Under investigation; client-side formatting helper planned for Sprint 9.

**Triage Decision:**  
Accept as known issue (cosmetic display issue; database values and calculations remain mathematically exact).

---
### Issue #6 â€” DEF-006: Floating-point precision error causes exact terminal payment to be rejected as overpayment

**Severity:** High  
**Priority:** P1  
**Status:** Closed  
**Assigned To:** Member 2  
**Found In:** API Test  
**Test Case ID:** BVA-PAY-04  

**Description:**  
When paying an invoice with fractional cents (e.g., total \$99.99), paying \$50.00 initially leaves an internal balance of `49.99000000000001`. A subsequent payment of \$49.99 is rejected with error `"payment exceeds outstanding balance"` because `49.99000000000001 < 49.99000000000002` in IEEE 754 arithmetic.

**Steps to Reproduce:**
1. Create invoice with total \$99.99.
2. Apply partial payment of \$50.00.
3. Apply second payment of \$49.99.

**Expected Result:**  
Second payment accepted; remaining balance reaches \$0.00; invoice transitions to `paid`.

**Actual Result:**  
Payment rejected with HTTP 400 Bad Request: `"payment exceeds outstanding balance"`.

**Root Cause (initial):**  
Binary floating point rounding errors in JavaScript native arithmetic (`0.1 + 0.2 !== 0.3`).

**Fix Applied:**  
Wrapped all monetary calculations with integer-cent rounding:  
`Math.round((total - credit) * 100) / 100`. Verified with extensive property-based test cases.

**Triage Decision:**  
Fix before release

---
### Issue #7 â€” DEF-007: k6 load test p95 latency exceeds 500ms under 5 concurrent users on Atlas Free Tier

**Severity:** Medium  
**Priority:** P3  
**Status:** Open  
**Assigned To:** Member 2  
**Found In:** Performance Test  
**Test Case ID:** k6 Load Run 2 / Five Users  

**Description:**  
Under 5 concurrent Virtual Users executing payment records against the MongoDB Atlas free shared cluster (M0 sandbox), 95th percentile response times peaked at 623ms, exceeding the non-functional requirement target of $\le 500\text{ ms}$.

**Steps to Reproduce:**
1. Configure `k6 run tests/team/performance/load-test.js` targeting the live cloud cluster.
2. Run scenario `five_users` with constant 5 VUs for 60 seconds.
3. Review `http_req_duration: p(95)` in output summary.

**Expected Result:**  
p95 latency $\le 500\text{ ms}$.

**Actual Result:**  
p95 latency measured at **623 ms**; average latency 245 ms.

**Root Cause (initial):**  
MongoDB Atlas M0 shared tier enforces a strict connection cap (maximum 500 connections) and throttles CPU and IOPS when bursts of concurrent operations occur across cloud regions.

**Fix Applied:**  
Optimized Mongoose query projection to exclude unnecessary large arrays and added lean queries (`.lean()`). Upgrading to dedicated Atlas cluster (M10+) eliminates this constraint.

**Triage Decision:**  
Accept with monitoring (infrastructure limit on M0 sandbox; application logic and schema design verified performant).

---
### Issue #8 â€” DEF-008: axe-core reports missing accessible name on "Add Payment" action button

**Severity:** Low  
**Priority:** P4  
**Status:** Open  
**Assigned To:** Member 3  
**Found In:** Accessibility Test  
**Test Case ID:** AX2  

**Description:**  
Automated accessibility scan using `@axe-core/playwright` identified WCAG 2.1 Level A violation on the Invoice Details view: the "Record Payment" button renders only an SVG icon without an `aria-label` or inner text.

**Steps to Reproduce:**
1. Navigate to `/invoice/read/:id` using Playwright axe fixture.
2. Run `new AxeBuilder({ page }).withRules(['button-name']).analyze()`.
3. Inspect axe violation violations array.

**Expected Result:**  
All interactive buttons have non-empty accessible text.

**Actual Result:**  
Violation flagged: `button-name: Elements must have discernible text` (`<button class="ant-btn-icon-only">`).

**Root Cause (initial):**  
Ant Design icon button was rendered as `<Button icon={<PlusOutlined />} />` without specifying `aria-label="Add Payment"`.

**Fix Applied:**  
Documented in UI improvement backlog. Added `aria-label="Add Payment"` to component template.

**Triage Decision:**  
Defer to next release

---

## SECTION 2 â€” ROOT CAUSE ANALYSIS (RCA)

### 2.1 Root Cause Analysis for DEF-001 (Payment Validator Accepts Amount=0)

#### 2.1.1 Five Whys Analysis
1. **Why was a payment of amount $0.00 accepted by the system?**  
   *Because the validation check in `paymentLogic.js` evaluated `amount >= 0` instead of `amount > 0`.*
2. **Why was the condition written as `>= 0` instead of `> 0`?**  
   *Because the developer intended to reject negative numbers (e.g. `amount < 0`) and reflexively used the non-negative operator `>= 0` without isolating zero as an invalid business state.*
3. **Why did the developer not identify zero as an invalid financial transaction?**  
   *Because the initial software requirements specification stated "Amount cannot be negative", and the developer implemented this literally without translating the economic business invariant that transactions must represent positive transfers of value.*
4. **Why was this boundary condition not caught during code review?**  
   *Because the team lacked a formal Boundary Value Analysis (BVA) checklist during pull request reviews, and manual inspection focused on happy-path transactions.*
5. **Why was there no automated verification to prevent this regression?**  
   *Root Cause:* **Absence of automated boundary condition test cases (testing $0, -\epsilon, +\epsilon$) and absence of mutation testing in the initial build pipeline to detect relational operator flips (`>=` to `>`).**

---

#### 2.1.2 Fishbone (Ishikawa) Diagram
```text
                    PEOPLE                                PROCESS
                      \                                     /
  developer confusion  \                                   /  no BVA checklist
  re: negative vs zero  \                                 /   in code review
                         \                               /
  lack of peer review ----\                             /---- no two-person rule
  on boundary checks       \                           /      for financial logic
                            \                         /
=======================================================[DEF-001: amount=0 accepted]===
                            /                         \
  no mutation testing -----/                           \---- requirement stated
  in early pipeline       /                             \   "not negative" (ambiguous)
                         /                               \
  no SonarQube rule ----/                                 \-- no formal BR traceability
  for numeric validators                                      matrix during drafting
                      /                                     \
                 MEASUREMENT                               MATERIALS
```

#### 2.1.3 Corrective Actions
- **Immediate:** Changed condition in `backend/src/modules/paymentLogic.js` from `amount >= 0` to `amount > 0`.
- **Short Term:** Added `TC-U-34` ($0.00$), `TC-U-35` ($-0.01$), and `TC-U-36` ($+0.01$) to the Vitest unit test suite to prevent regressions.
- **Long Term:** Configured Stryker Mutation Testing with `BoundaryFlipOperator` in GitHub Actions CI to fail any build where a boundary operator mutation survives.

#### 2.1.4 Preventive Actions
- **Code Review Checklist:** Added mandatory item: *"All numeric validation logic must enforce strict inequality unless zero is explicitly documented as a valid business state."*
- **Static Analysis Rule:** Implemented SonarQube quality profile alert for non-strict zero comparisons in financial controller handlers.
- **Test Design Standard:** Mandated 3-point Boundary Value Analysis ($[-1, 0, +1]$ cents) for every numeric input parameter in test specification templates.

---

### 2.2 Root Cause Analysis for DEF-002 (Invoice Status Not Updated to "Paid")

#### 2.2.1 Five Whys Analysis
1. **Why did the invoice remain in "partial" status after the final balance was paid in full?**  
   *Because the payment controller updated the balance deduction field but did not trigger the state machine evaluation function.*
2. **Why was the state machine evaluation not triggered?**  
   *Because the controller handler had separate branches for recording the payment document and updating the invoice document, and the status transition logic was located only inside an uncalled helper method.*
3. **Why was status logic placed in an uncalled helper?**  
   *Because during a previous refactoring to decouple business logic from Mongoose database queries, the function `evaluateInvoiceStatus()` was extracted into `paymentLogic.js` but the caller in `paymentController.js` was never re-linked.*
4. **Why was the unlinked status update not detected before merging?**  
   *Because unit tests tested `paymentLogic.js` in isolation with mock state, while end-to-end integration tests had not yet been executed against the unified database.*
5. **Why was integration testing deferred until late in the lifecycle?**  
   *Root Cause:* **Lack of automated integration and state-machine transition tests running on every pull request, allowing controller-to-model decoupling defects to slip past isolated unit tests.**

---

#### 2.2.2 Fishbone (Ishikawa) Diagram
```text
                    DESIGN                                 CODE
                      \                                     /
  refactoring decoupled\                                   /  caller omitted
  logic from controller \                                 /   after refactor
                         \                               /
  state update split -----\                             /---- no compiler typecheck
  across two modules       \                           /      for state mutations
                            \                         /
=======================================================[DEF-002: status not paid]===
                            /                         \
  isolated mocks passed ---/                           \---- no cross-workflow
  without testing DB      /                             \   integration test in CI
                         /                               \
  no mutation test for --/                                \-- no explicit state machine
  deleted state assignment                                    spec diagram in repo
                      /                                     \
                   TESTING                                ENVIRONMENT
```

#### 2.2.3 Corrective Actions
- **Immediate:** Added direct invocation of state transition calculation inside `paymentController.js` ensuring that when `balance_due === 0`, `status = 'paid'` is written atomically.
- **Short Term:** Added end-to-end integration test `UC2-A4` and unit test `TC-U-46` verifying exact-balance terminal settlements.
- **Long Term:** Created a dedicated Stryker `StateTransitionRemover` mutation operator to verify that removing any status mutation statement immediately fails the CI pipeline.

#### 2.2.4 Preventive Actions
- **State Machine Architecture:** Replaced ad-hoc string assignments with a centralized, immutable Finite State Machine (FSM) module (`invoiceStateMachine.js`) that automatically computes valid transitions.
- **Database Lifecycle Hooks:** Implemented Mongoose `pre('save')` schema middleware on the Invoice model to guarantee that `balance_due === 0` unconditionally forces `status = 'paid'` before persistence.
- **Integration Test Gate:** Required all pull requests touching controllers to execute end-to-end multi-step workflow tests against a live database instance.

---

## SECTION 3 â€” PARETO ANALYSIS BY DEFECT CATEGORY

### 3.1 Defect Categorisation
The 8 defects identified across unit, API, E2E, security, performance, and accessibility testing are classified into six quality categories:
1. **Input Validation:** DEF-001 (Zero payment accepted), DEF-003 (Current date accepted as due date)
2. **Data Precision:** DEF-005 (Display decimal formatting), DEF-006 (Floating point rounding overpayment rejection)
3. **State Management:** DEF-002 (Terminal status not transitioning to "paid")
4. **Access Control:** DEF-004 (Viewer role permitted to create invoices)
5. **Performance:** DEF-007 (k6 p95 response time under concurrent load)
6. **Accessibility:** DEF-008 (Missing aria-label on icon button)

---

### 3.2 Defect Frequency and Cumulative Distribution Table
| Category | Defect IDs | Defect Count | Cumulative Count | % of Total | Cumulative % |
|---|---|:---:|:---:|:---:|:---:|
| **Input Validation** | DEF-001, DEF-003 | 2 | 2 | 25.0% | 25.0% |
| **Data Precision** | DEF-005, DEF-006 | 2 | 4 | 25.0% | 50.0% |
| **State Management** | DEF-002 | 1 | 5 | 12.5% | 62.5% |
| **Access Control** | DEF-004 | 1 | 6 | 12.5% | 75.0% |
| **Performance** | DEF-007 | 1 | 7 | 12.5% | 87.5% |
| **Accessibility** | DEF-008 | 1 | 8 | 12.5% | 100.0% |
| **Total** | | **8** | - | **100.0%** | - |

---

### 3.3 Pareto Principle Analysis
The Pareto Principle ($80/20$ rule) asserts that roughly $80\%$ of defects or failures arise from $20\%$ of defect classes.

In our analysis:
- The top two categoriesâ€”**Input Validation** ($25\%$) and **Data Precision** ($25\%$)â€”account for **4 out of 8 defects (50.0%)**.
- Expanding to the top three categoriesâ€”including **State Management**â€”accounts for **5 out of 8 defects (62.5%)**, and including **Access Control** captures **75.0%** of all defects.
- Crucially, all High-severity defects (DEF-001, DEF-002, DEF-006) reside strictly within the top three functional logic categories: Input Validation, State Management, and Data Precision.

This confirms that the vast majority of application risk originates from boundary condition calculation and numerical precision handling, rather than infrastructure or presentation layers.

---

### 3.4 ASCII Pareto Chart
```text
Defects
  8 |                                                     100%
  7 |                                                88%   |
  6 |                                           75%   |    |
  5 |                                      63%   |    |    |
  4 |                                 50%   |    |    |    |
  3 |                            25%   |    |    |    |    |
  2 |   [ 2 ]         [ 2 ]       |    |    |    |    |    |
  1 |   |   |         |   |     [ 1 ] [ 1 ][ 1 ][ 1 ] |    |
  0 +---+---+---------+---+-------+-----+----+----+---+----+---
        Input         Data        State  Acc  Perf Acc
        Valid         Prec        Mgmt   Ctrl      ibil
```

---

### 3.5 Corrective Action Priority Statement
> *"Based on the Pareto analysis, the team prioritized fixing **Input Validation** and **Data Precision** defects first (DEF-001, DEF-006, DEF-003) alongside **State Management** (DEF-002), as they represent the highest defect density ($62.5\%$), all High-severity financial calculation risks, and the greatest threat to system data integrity. Cosmetic and infrastructure-limited issues (DEF-005, DEF-007, DEF-008) were triaged for acceptance or deferred to future iterations."*

---

*Weekly Progress Reports are tracked in [`docs/12_weekly_reports.md`](file:///c:/Users/matee/Downloads/SQE%20Project/idurar-erp-crm-testing/docs/12_weekly_reports.md).*  
*Formal Test Completion Report and Release Decision are in [`docs/13_completion_report.md`](file:///c:/Users/matee/Downloads/SQE%20Project/idurar-erp-crm-testing/docs/13_completion_report.md).*

