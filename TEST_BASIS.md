# TEST BASIS SPECIFICATION
**Course:** SE3002 Software Quality Engineering — FAST-NUCES (Fall 2026)  
**Target MIS:** IDURAR ERP/CRM — Open Source ERP/CRM  
**Target Module:** Invoice and Payment Processing Workflows  
**Test Suite Branch:** `team-tests`  
**Restructure Branch:** `chore/repo-structure`  

---

## 1. Upstream System Identification
- **Upstream Repository URL:** `https://github.com/idurar/idurar-erp-crm.git`
- **Upstream Open Source Licence:** GNU Affero General Public License v3.0 (`AGPL-3.0`)
- **Verified Upstream Commit Hash:** `1ce89d3a25d294ee1a8ad3a769b0ff6e490d39d5`
- **Upstream Release Tag:** `v2.1.0` (Merge pull request #340 from idurar/issues/core-less-issue)
- **Repository Setup Script:** `scripts/setup-upstream.ps1` (clones upstream into `./upstream/`, checks out `1ce89d3a25d294ee1a8ad3a769b0ff6e490d39d5`, and prints `git rev-parse HEAD`).
- **Vendoring Policy:** The test repository **does not vendor** the upstream application codebase. Upstream is cloned externally on-demand via the setup script and tracked in `.gitignore`.

---

## 2. Test Scope: Workflows & Functional Requirements

### 2.1 Workflow 1: Invoice Creation & Issuance
- **Starting Condition:** Authenticated administrator (Sales Manager); at least one client record exists in the system.
- **User Action:** Submits an invoice payload specifying client ID, line items with positive quantities and unit prices, tax rate, discount, and future due date.
- **Expected Outcome:** System calculates item totals, subtotal, tax amount, and grand total; initializes `paymentStatus = "unpaid"`, `credit = 0`, and persists the invoice record.

### 2.2 Workflow 2: Payment Recording & Balance Settlement
- **Starting Condition:** An existing invoice with `paymentStatus != "paid"` and outstanding balance $> 0$.
- **User Action:** Submits a payment specifying the target invoice ID, payment amount $> 0$, date, and payment mode.
- **Expected Outcome:** System deducts amount from invoice outstanding balance, increments credit, creates payment ledger record, and transitions invoice state to `"partial"` or `"paid"`.

### 2.3 Shared Records
- **Shared Entity:** `Invoice` collection record (`_id`, `total`, `credit`, `balance_due`, `paymentStatus`).
- **Mutation Pattern:** Workflow 1 **creates** the invoice record with initial balance; Workflow 2 **reads** the outstanding balance and **mutates** `credit`, `balance_due`, and `paymentStatus`.

---

## 3. Functional Requirements (FR1 – FR8)
- **FR1 (Line Item Calculation):** System calculates line item total as $\text{quantity} \times \text{unit price}$.
- **FR2 (Subtotal & Grand Total):** Grand total is computed as $\text{subTotal} + \text{taxAmount} - \text{discount}$.
- **FR3 (Future Due Date):** Invoice due date must be strictly after the creation date.
- **FR4 (Initial State Initialization):** Newly issued invoices must have `paymentStatus = "unpaid"` and `credit = 0`.
- **FR5 (Payment Balance Deduction):** Applying payment decreases invoice `balance_due` by exactly the paid amount.
- **FR6 (Payment Rejection):** Payments exceeding outstanding balance or with amount $\le 0$ must be rejected.
- **FR7 (State Machine Transitions):** Invoice status becomes `"partial"` on partial payment, and `"paid"` when balance reaches $0$.
- **FR8 (Audit Immutability):** Payments against an invoice with `paymentStatus = "paid"` are rejected.

---

## 4. Business Rules Under Test
- **BR1 (Strict Numerical Positivity Limit):** Quantity $> 0$, unit price $> 0$, and payment amount $> 0$. Zero and negative values are strictly disallowed.
- **BR2 (Compound Decision with Multiple Conditions):** A payment application is accepted **if and only if**:
  $$(\text{amount} > 0) \land (\text{amount} \le \text{invoice.balance\_due})$$
  Evaluated via complete Decision Table and MC/DC vector analysis.
- **BR3 (State Transition Invariant):** Permitted transitions: $\text{unpaid} \to \text{partial} \to \text{paid}$ and $\text{unpaid} \to \text{paid}$. Reversal to unpaid or mutations to paid invoices are disallowed.
- **BR4 (Temporal Boundary Limit):** Due date must be strictly in the future ($\text{dueDate} > \text{currentDate}$).

---

## 5. User Roles and Access Matrix
- **Admin / Sales Manager:** Full permissions across invoice and payment endpoints (`POST`, `GET`, `PUT`, `DELETE`).
- **Viewer / Read-Only Auditor:** Read-only inspection privileges (`GET` endpoints). State-mutating operations (`POST`, `PUT`, `DELETE`) return `403 Forbidden`.
- **Unauthenticated:** All protected endpoints return `401 Unauthorized`.

---

## 6. Recorded Test Basis Assumptions (A1.1 – A3.1)

- **Assumption A1.1 (Dynamic Balance Invariant):**  
  IDURAR tracks outstanding balance dynamically via the difference $(\text{total} - \text{credit})$. A newly created invoice must strictly initialize `credit: 0` and `paid_amount: 0`, guaranteeing that initial $\text{balance\_due} = \text{total}$.

- **Assumption A1.2 (Server-Side Schema Enforcement):**  
  In the absence of Mongoose schema-level minimum validators on line item quantity and price in legacy upstream code, the application layer must enforce arithmetic validity before database persistence. Any acceptance of quantity or price $\le 0$ represents an assertion defect against **BR1**.

- **Assumption A2.1 (No Overpayment Escrow Credit):**  
  Overpayments are not credited to an unapplied customer deposit or escrow ledger. Any transaction where $\text{paymentAmount} > \text{balance\_due}$ must be rejected outright with an HTTP `400` / `409` and a descriptive error message without partial deduction.

- **Assumption A2.2 (Transactional Atomicity on Payment Write Failure):**  
  Payment recording and invoice balance deduction must be strictly atomic. If persistence of the invoice balance fails (e.g. simulated `MongoNetworkError`), no orphan payment record may remain committed in the database.

- **Assumption A3.1 (Immediate Cross-Workflow Status Propagation):**  
  When a payment is successfully processed in Workflow 2, the shared invoice entity's `paymentStatus` must immediately reflect `"partial"` (if $\text{balance\_due} > 0$) or `"paid"` (if $\text{balance\_due} == 0$), and any subsequent payment request against a `"paid"` invoice must be rejected.
