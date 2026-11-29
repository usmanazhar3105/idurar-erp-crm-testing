# Comprehensive Project Defense & Viva Preparation Guide
**Course:** SE3002 Software Quality Engineering — FAST-NUCES (Fall 2026)  
**Target System:** IDURAR ERP/CRM (v2.1.0) — Invoice and Payment Module  
**Repository Branch:** `chore/repo-structure` (PR targeting `team-tests`)  
**Document Version:** 1.0.0 (Final Deliverable)

---

## 1. Executive Overview & Viva Strategy

During the course viva, examiners evaluate both individual mastery of assigned areas and end-to-end comprehension of software quality engineering principles. This guide prepares each team member to defend technical decisions, explain mathematical formulations, demonstrate test execution, and handle live modification tasks.

### Team Ownership Structure
| Member Name | Roll Number | Primary Area | Core Focus Domains |
|---|---|---|---|
| **Usman Azhar** | `24I-3105` | **Area 1** | Static Analysis, SonarQube, CFG, MCC, MC/DC, Vitest (100% Coverage), Stryker & Custom Mutators, CI/CD Pipeline |
| **Muhammad Abdullah** | `24I-3141` | **Area 2** | OpenAPI 3.0.3, Spec-Driven Test Data Generator, Equivalence Partitioning, 3-Point BVA, API Test Suite, Idempotency & Rejections |
| **Abdul Mateen Baig** | `24I-3019` | **Area 3** | E2E Automation (Playwright POM), WCAG 2.1 AA Accessibility (axe-core), Defensive Security (RBAC/ZAP), Performance (k6), Chaos DB Recovery |

---

## 2. Area 1 Defense Guide: Usman Azhar (`24I-3105`)

### Key Topic 1: Control Flow Graphs (CFG) & McCabe Cyclomatic Complexity
- **Examiner Question:** *"How did you calculate the Cyclomatic Complexity for `evaluateBR1` and `evaluateBR2`? Show the formula and explain how basis paths are derived."*
- **Candidate Defense:**
  - Formula: \( V(G) = E - N + 2P \) where \( E \) is edges, \( N \) is nodes, and \( P \) is connected components (\( P = 1 \) for a single procedure).
  - Alternative formulation: \( V(G) = P_{pred} + 1 \) where \( P_{pred} \) is the number of predicate/decision nodes.
  - In `evaluateBR1(invoice, payment)`:
    - Decisions: Check invoice status (`cancelled`), check currency match (`inv.currency === pay.currency`), check payment amount range (\( 0 < pay.amount \le inv.remaining \)).
    - \( V(G) = 4 \) giving 4 linearly independent basis paths through the function.
  - In `evaluateBR2(totalPaid, invoiceTotal)`:
    - Compound condition: \( (totalPaid \ge invoiceTotal) \lor (|invoiceTotal - totalPaid| < 0.01) \).
    - If expanded into atomic conditions, complexity reflects short-circuit evaluation paths.

### Key Topic 2: Multiple Condition Coverage (MCC) vs. MC/DC
- **Examiner Question:** *"Why is 100% branch coverage insufficient, and how did you prove MC/DC for Rule BR2?"*
- **Candidate Defense:**
  - Branch coverage only guarantees that each overall decision evaluates to True and False at least once. It does not verify that individual conditions inside compound predicates independently affect the outcome.
  - Multiple Condition Coverage (MCC) tests all \( 2^N \) condition combinations, which scales exponentially (for \( N = 4 \), 16 tests; for \( N = 10 \), 1024 tests).
  - **MC/DC (Modified Condition/Decision Coverage)** scales linearly (\( N + 1 \) tests). It requires:
    1. Each decision takes all possible outcomes.
    2. Each condition takes all possible outcomes.
    3. Each condition is shown to **independently affect** the decision outcome (holding all other conditions fixed).
  - For Decision BR2: `C1: totalPaid >= invoiceTotal`, `C2: Math.abs(invoiceTotal - totalPaid) < 0.01`:
    - Truth Table:
      - Vector 1: `(T, F) -> Decision: TRUE` (e.g., paid 500, total 500)
      - Vector 2: `(F, T) -> Decision: TRUE` (e.g., paid 499.995, total 500)
      - Vector 3: `(F, F) -> Decision: FALSE` (e.g., paid 300, total 500)
    - Pair for C1 independence: Vector 1 vs. Vector 3 (holding C2 False; flipping C1 flips Decision from True to False).
    - Pair for C2 independence: Vector 2 vs. Vector 3 (holding C1 False; flipping C2 flips Decision from True to False).
    - Minimal MC/DC suite: Exactly 3 tests (TC-MCDC-01, TC-MCDC-02, TC-MCDC-03).

### Key Topic 3: 100% Coverage Enforcement in Vitest
- **Examiner Question:** *"How did you prevent fake 100% coverage numbers, and how is it enforced?"*
- **Candidate Defense:**
  - Hand-written HTML reports were deleted. Coverage is generated live using `@vitest/coverage-v8`.
  - In `backend/vitest.config.ts`, thresholds are strictly locked:
    ```javascript
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'lcov'],
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100
      }
    }
    ```
  - We separated unit tests from Playwright E2E/API tests. Vitest only measures true production business logic (`invoiceLogic.js`, `paymentLogic.js`). Running `npm run test:unit:coverage` executes 105 tests with zero uncovered branches or lines.

### Key Topic 4: Mutation Testing & Custom Mutators
- **Examiner Question:** *"StrykerJS doesn't support custom mutator plugins in modern versions. How did you implement BoundaryFlip and StateTransitionRemover?"*
- **Candidate Defense:**
  - Modern StrykerJS v8 does not expose a `PluginKind.Mutator` interface.
  - To fulfill the project brief without faking results, we developed an in-house mutation runner: `tests/team/mutation/run-custom-mutants.js`.
  - It mutates target AST/code patterns in-memory, executes Vitest against each mutant, and records whether our unit tests kill the mutant.
  - **BoundaryFlip:** Replaces `>` with `>=`, and `<=` with `<` at boundary conditions (`qty <= 0` -> `qty < 0`).
  - **StateTransitionRemover:** Replaces status updates (`status = 'paid'`) with corrupted values or drops.
  - Real execution: 7 out of 7 custom mutants killed (100% mutation score), written to `reports/mutation/custom-operators.json`.

### Key Topic 5: CI Pipeline Quality Gate
- **Examiner Question:** *"How does GitHub Actions enforce code quality? Can someone bypass a failing test?"*
- **Candidate Defense:**
  - `.github/workflows/sqe-ci.yml` contains zero `continue-on-error: true` flags and zero `|| true` shell bypasses.
  - Jobs:
    1. `lint`: Code quality check.
    2. `unit-coverage`: Fails if coverage falls below 100%.
    3. `mutation-tests`: Fails if Stryker or custom mutation score falls below 80%.
    4. `sonar-analysis`: Scans code and evaluates SonarQube Quality Gate.
    5. `api-e2e-tests`: Checks out upstream at pinned commit `1ce89d3a25d294ee1a8ad3a769b0ff6e490d39d5`, starts backend/frontend with sanitized secrets, and runs API/E2E suites.
    6. `quality-gate`: Required aggregate gate for PR merges.

---

## 3. Area 2 Defense Guide: Muhammad Abdullah (`24I-3141`)

### Key Topic 1: OpenAPI 3.0.3 Specification Design
- **Examiner Question:** *"What fields and constraints are modeled in `openapi.yaml` for Invoices and Payments?"*
- **Candidate Defense:**
  - We modeled schemas under `components.schemas`:
    - `InvoiceInput`:
      - `client`: string, `minLength: 1`.
      - `currency`: enum `['USD', 'EUR', 'GBP', 'CAD']`.
      - `taxRate`: number, `minimum: 0`, `maximum: 100`.
      - `items`: array, `minItems: 1`. Item schema: `quantity` (`exclusiveMinimum: 0`), `price` (`exclusiveMinimum: 0`), `itemName` (`minLength: 1`).
    - `PaymentInput`:
      - `invoiceId`: string, MongoDB ObjectId pattern (`^[0-9a-fA-F]{24}$`).
      - `amount`: number, `exclusiveMinimum: 0`.
      - `paymentMethod`: enum `['cash', 'bank_transfer', 'credit_card', 'paypal']`.
      - `currency`: enum matching invoice.

### Key Topic 2: Spec-Driven Test Data Generator Engine
- **Examiner Question:** *"Explain how `generator.js` dynamically generates EP and 3-point BVA test vectors directly from the YAML spec."*
- **Candidate Defense:**
  - The script parses `tests/team/data/openapi.yaml` using `js-yaml`.
  - For numeric fields with `exclusiveMinimum: 0`:
    - Valid EP class: \( x > 0 \).
    - Invalid EP class: \( x \le 0 \).
    - **3-Point BVA:**
      1. Boundary below: `-0.01` (Invalid).
      2. On-boundary: `0.00` (Invalid, since exclusive).
      3. Boundary above: `+0.01` (Valid, smallest allowed currency increment).
  - For array `items` with `minItems: 1`:
    - Boundary below: 0 items (Invalid).
    - On-boundary: 1 item (Valid).
    - Boundary above: 2 items (Valid).
  - The script saves all 34 derived vectors to `tests/team/data/generated-test-data.json`.

### Key Topic 3: Two-Constraint Dynamic Change Demo (`npm run data:demo`)
- **Examiner Question:** *"Show that the generator is truly spec-driven and not hardcoded."*
- **Candidate Defense:**
  - We provide an automated demo script: `node tests/team/data/demo-constraint-change.js`.
  - It modifies `openapi.yaml` in-memory:
    1. Sets `minItems: 2` on invoice items (requiring at least 2 line items).
    2. Adds `maximum: 10000.00` on payment amount.
  - The demo re-derives vectors and prints:
    - Original vector count: 34.
    - Updated vector count: 38 (+4 new boundary vectors: 9999.99, 10000.00, 10000.01, and 1-item rejection).
    - This mathematically proves the generator is 100% schema-driven.

### Key Topic 4: Duplicate Payment Idempotency & Rejection Read-Back
- **Examiner Question:** *"How do you test that duplicate payments are rejected and no ghost records exist?"*
- **Candidate Defense:**
  - Test `IDEM-01` in `invoice-api.test.js`:
    - Issues a payment request with a unique transaction reference.
    - Re-issues the exact same request payload immediately.
    - Asserts that the second attempt returns 400/409 Conflict.
    - Queries the invoice `totalPaid` and payments sub-document to verify that only a single payment was recorded.
  - Rejection read-back test:
    - Sends an invalid payment payload (e.g., negative amount).
    - Captures the 400 Bad Request error.
    - Fetches the invoice via `GET /api/invoice/read/:id` and verifies `paymentStatus` remains unchanged and `totalPaid` was not incremented.

---

## 4. Area 3 Defense Guide: Abdul Mateen Baig (`24I-3019`)

### Key Topic 1: Playwright Page Object Model Architecture
- **Examiner Question:** *"Why Page Object Model (POM), and how did you structure UC1 and UC2?"*
- **Candidate Defense:**
  - POM decouples test specification logic from DOM selectors, maximizing maintainability.
  - Architecture:
    - `tests/team/e2e/pages/BasePage.ts`: Common navigation, notifications, loading states.
    - `tests/team/e2e/pages/InvoicePage.ts`: UC1 interactions (client select, item inputs, tax rate, date picker, submit button).
    - `tests/team/e2e/pages/PaymentPage.ts`: UC2 interactions (invoice search, amount input, payment mode dropdown, notes, submit).
  - Tests call high-level semantic methods like `invoicePage.createInvoice(...)` and `paymentPage.recordPayment(...)`.

### Key Topic 2: Keyboard Accessibility & Error-Then-Correction
- **Examiner Question:** *"How did you verify keyboard-only navigation and error recovery?"*
- **Candidate Defense:**
  - **Keyboard Navigation Test:**
    - Tab sequence is verified without mouse clicks.
    - The test presses `Tab`, reads `document.activeElement.getAttribute('name')` or selector ID, and accumulates the focus path into an array.
    - Asserts the traversal order: Client -> Item Name -> Quantity -> Price -> Tax Rate -> Submit.
    - Asserts pressing `Enter` submits the form.
  - **Error-Then-Correction Test:**
    - Submits invalid input (quantity = -5).
    - Asserts exact validation error message: `"Quantity must be greater than 0"`.
    - Corrects value via `fill('5')`.
    - Resubmits and verifies notification badge changes to `"Invoice created successfully"`.

### Key Topic 3: Automated WCAG 2.1 AA Accessibility (axe-core)
- **Examiner Question:** *"How is accessibility tested, and why did you eliminate violation thresholds?"*
- **Candidate Defense:**
  - In `tests/team/e2e/accessibility.spec.ts`, we inject `@axe-core/playwright`.
  - Scans both `/invoice` and `/payment` views against `['wcag2a', 'wcag2aa', 'wcag21aa']`.
  - The previous suite had weak filters ignoring moderate/minor defects. We updated the assertion to zero tolerance:
    ```typescript
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.length).toBe(0);
    ```
  - If any contrast, missing label, or ARIA attribute issue exists, the build fails immediately.

### Key Topic 4: Defensive Security & RBAC Access Matrix
- **Examiner Question:** *"What security aspects did you verify without running illegal attacks?"*
- **Candidate Defense:**
  - Defensive verification only:
    1. **RBAC Access Control:** Tested Admin, Employee, and Viewer roles. Verified Viewer token receives `403 Forbidden` on `POST /api/invoice/create`, `PATCH /api/invoice/update`, and `POST /api/payment/create`.
    2. **Dependency Vulnerability Audit:** Parsed real `npm audit --json`. Identified 3 critical vulnerabilities in `tinypool` (devDependency in vitest) and 2 moderate in `esbuild`. Documented in `docs/09_security.md` with risk mitigation.
    3. **OWASP ZAP Passive Baseline:** Configured proxy baseline scan against running Express server to catch missing security headers (`X-Content-Type-Options`, `Content-Security-Policy`).

### Key Topic 5: Performance Under Load & Resiliency Testing
- **Examiner Question:** *"What were your k6 load test targets and how did you test database failure recovery?"*
- **Candidate Defense:**
  - **k6 Load Test (`tests/team/performance/load-test.js`):**
    - 20 virtual users ramping up over 2 minutes.
    - Target SLAs: p95 latency < 500ms, error rate < 1.0%.
    - Verified against cloud Atlas instance.
  - **Chaos Recovery Test (`tests/team/api/recovery.test.js`):**
    - Simulates sudden MongoDB network disconnect during multi-step invoice status transition.
    - Verifies Mongoose driver transaction aborts cleanly, no partial balance updates persist, and subsequent operations reconnect cleanly.
    - Executed live in Vitest: 3/3 tests pass.

---

## 5. Live Demonstration Tasks & Walkthrough Scenarios

During the viva, examiners may ask the team to make a code or spec modification on the spot.

### Scenario A: Business Rule Change (e.g., Maximum Discount or Tax Rate Cap)
1. **Task:** Change maximum allowed tax rate from 100% to 50%.
2. **Steps:**
   - Modify `backend/src/modules/invoiceLogic.js` rule check (`taxRate > 50`).
   - Run `npm run test:unit`. Watch TC-U-12 fail.
   - Update unit test boundary vector in `tests/team/unit/invoice.test.js`.
   - Update `tests/team/data/openapi.yaml` (`maximum: 50`).
   - Run `npm run data:generate` to regenerate test vectors.
   - Re-run `npm run test:unit:coverage` -> 100% pass.

### Scenario B: Adding a New Payment Currency
1. **Task:** Add `AED` (UAE Dirham) to accepted currencies.
2. **Steps:**
   - Update enum in `tests/team/data/openapi.yaml`.
   - Update allowed currency array in `backend/src/modules/paymentLogic.js`.
   - Add unit test case in `tests/team/unit/payment.test.js`.
   - Re-run `npm run test:unit` and `npm run test:mutation`.

---

## 6. Examiner Quick Reference Cheat Sheet

```
+--------------------------------------------------------------------------+
| REPO COMMANDS CHEAT SHEET                                                |
+--------------------------------------------------------------------------+
| Run Unit Tests:           npm run test:unit                              |
| Run Unit Coverage:        npm run test:unit:coverage                     |
| Run Custom Mutators:      npm run test:mutation                          |
| Run Spec Data Generator:  npm run data:generate                          |
| Run Constraint Demo:      npm run data:demo                              |
| Run Dependency Audit:     npm run audit                                  |
| Setup Upstream:           powershell scripts/setup-upstream.ps1          |
+--------------------------------------------------------------------------+
| KEY NUMBERS & METRICS                                                    |
+--------------------------------------------------------------------------+
| Unit Tests:               105 passing (100% statements, branches, lines) |
| Custom Mutants:           7/7 killed (100% score)                        |
| Generator Vectors:        34 vectors (3-point BVA, EP classes)           |
| Constraint Demo:          34 -> 38 vectors (+4 vectors on 2 constraints) |
| Upstream Pinned Hash:     1ce89d3a25d294ee1a8ad3a769b0ff6e490d39d5      |
| Base Branch:              team-tests                                     |
| Working Branch:           chore/repo-structure                           |
+--------------------------------------------------------------------------+
```
