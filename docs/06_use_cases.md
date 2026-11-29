# Formal Use Case Specifications: Invoice and Payment Management
**System Under Test:** IDURAR ERP/CRM (v2.1.0)  
**Target Course:** SE3002 Software Quality Engineering — FAST-NUCES  
**Module:** Financial Accounting (Invoice & Payment Subsystems)  
**Authors:** Senior Software Quality Engineering Group  

---

## 1. Use Case UC1 — Create Invoice

### 1.1 Metadata
- **Use Case ID:** `UC1`
- **Use Case Name:** Create Client Invoice
- **Primary Actor:** Sales Manager (Admin Role)
- **Secondary Actors:** Client (recipient of ledger invoice), MongoDB Atlas Persistence Engine
- **Frequency of Use:** High (approx. 50–200 transactions daily per tenant organization)
- **Special Requirements:** Responsive UI adhering to WCAG 2.1 AA accessibility; high-precision arithmetic rounding to 2 decimal places.

### 1.2 Preconditions
1. The Sales Manager is authenticated in the system with valid Admin JWT credentials.
2. At least one Client entity exists in the `clients` collection with an assigned MongoDB `ObjectId`.
3. The IDURAR Express backend API service (`http://localhost:8888`) and MongoDB database are online.

### 1.3 Postconditions
#### Success Postconditions:
1. A new Invoice document is persisted in the `invoices` collection with unique sequential number.
2. The initial `paymentStatus` is set strictly to `"unpaid"`.
3. The invoice `total` equals the exact sum of line items plus taxes minus discounts.
4. The invoice `credit` is initialized to $0.00$, and `balance_due` equals `total`.
5. The UI displays the newly created invoice detail screen with visible success notifications.

#### Failure Postconditions:
1. No record is inserted into the `invoices` collection.
2. System state and database balances remain completely unchanged.
3. The UI highlights violating form fields with contextual validation error messages.

### 1.4 Main Success Scenario (MSS)
1. Sales Manager navigates to the **Invoices** module via the left navigation panel (`/invoice`).
2. Sales Manager clicks the **"New Invoice"** button.
3. System loads the invoice creation form, populating default issue date (today) and currency (USD).
4. Sales Manager selects the target client (`"E2E Test Client"`) from the client lookup dropdown.
5. Sales Manager adds Line Item 1: `itemName = "Web Dev Service"`, `quantity = 10`, `price = 25.00`.
6. System dynamically computes and displays Line Item 1 subtotal as `$250.00`.
7. Sales Manager adds Line Item 2: `itemName = "Hosting Setup"`, `quantity = 1`, `price = 250.00`.
8. System dynamically updates aggregate invoice total to `$500.00`.
9. Sales Manager selects a due date 30 days in the future (`Date.now() + 30 days`).
10. Sales Manager confirms the currency is set to `USD`.
11. Sales Manager clicks the **"Create Invoice"** button.
12. System validates input data against business rules BR1 and BR4, dispatches `POST /api/invoice/create`, and persists the record.
13. System displays the invoice summary page showing `Status: unpaid`, `Total: $500.00`, `Balance Due: $500.00`.

---

### 1.5 Alternative Flows

#### Alternative Flow A1 — Line Item Quantity Equal to or Below Zero (BR1 Violation)
- **Trigger Condition:** Sales Manager inputs `quantity = 0` or negative quantity on any line item.
- **Flow Steps:**
  1. At Step 5 or 7 of Main Flow, user enters `quantity = 0`.
  2. Sales Manager clicks **"Create Invoice"**.
  3. Client-side validator and API route intercept the submission.
  4. System displays form validation error: *"Quantity must be greater than 0"*.
  5. Form submission is halted; URL remains on `/invoice/create`.
- **Outcome:** Invoice is not created; user remains on form to correct quantity.

#### Alternative Flow A2 — Invalid or Past Due Date (BR4 Violation)
- **Trigger Condition:** Sales Manager enters a due date in the past (e.g., yesterday) or today's date.
- **Flow Steps:**
  1. At Step 9 of Main Flow, user selects yesterday's date.
  2. Sales Manager clicks **"Create Invoice"**.
  3. Date validator checks: `targetDate <= currentDate`.
  4. System highlights the date picker with error: *"Due date must be a valid future date"*.
- **Outcome:** Form submission is blocked; no database persistence occurs.

---

### 1.6 Exception Flows

#### Exception Flow E1 — Unauthenticated User Navigation
- **Trigger Condition:** Direct URL navigation to `/invoice/create` without an active session or JWT token.
- **Flow Steps:**
  1. User navigates directly to `http://localhost:3000/invoice/create`.
  2. React Router authentication guard detects missing JWT in `localStorage`/cookies.
  3. System terminates routing and redirects user to `/login`.
  4. Login screen is rendered with prompt *"Please sign in to continue"*.
- **Outcome:** Access denied; unauthenticated user cannot view or submit invoice forms.

#### Exception Flow E2 — Non-Admin Role Authorization Restriction (Viewer Role)
- **Trigger Condition:** Authenticated user with Viewer privileges attempts to create an invoice.
- **Flow Steps:**
  1. Viewer user logs in and navigates to `/invoice`.
  2. UI evaluates RBAC claims: **"New Invoice"** button is hidden or disabled.
  3. If user attempts a forged direct API call (`POST /api/invoice/create`), backend middleware evaluates role.
  4. Backend rejects request with `HTTP 403 Forbidden` (`{ success: false, message: "Unauthorized action" }`).
- **Outcome:** Viewer cannot write or create financial records.

---

### 1.7 Business Rules Referenced
- **BR1:** Line item quantity and unit price must be strictly $> 0$.
- **BR4:** Invoice due date (`expiredDate`) must be a valid future date relative to issue date.

---

## 2. Use Case UC2 — Record Payment

### 2.1 Metadata
- **Use Case ID:** `UC2`
- **Use Case Name:** Record Invoice Payment Transaction
- **Primary Actor:** Sales Manager (Admin Role)
- **Secondary Actors:** Banking Gateway / Cashier, MongoDB Atlas Persistence Engine
- **Frequency of Use:** High (approx. 40–150 transactions daily per tenant organization)
- **Special Requirements:** Transactional atomicity: updating invoice credit and creating payment record must succeed or fail as a single unit.

### 2.2 Preconditions
1. Sales Manager is logged in with Admin privileges.
2. Target Invoice document exists in MongoDB with `paymentStatus != "paid"` and `balance_due > 0`.
3. Backend API service (`POST /api/payment/create`) is operational.

### 2.3 Postconditions
#### Success Postconditions:
1. A new Payment record is inserted into the `payments` collection.
2. The associated Invoice document's `credit` is incremented by the exact payment amount.
3. The invoice `balance_due` is reduced by the exact payment amount.
4. If `balance_due == 0`, invoice `paymentStatus` transitions to `"paid"`.
5. If `balance_due > 0`, invoice `paymentStatus` transitions to `"partial"`.
6. UI reflects updated payment ledger and recalculated balances.

#### Failure Postconditions:
1. No record is inserted into the `payments` collection.
2. The invoice `credit`, `balance_due`, and `paymentStatus` remain completely untouched.
3. Informative error banner explains the constraint failure.

### 2.4 Main Success Scenario (MSS) — Partial Payment
1. Sales Manager navigates to **Invoices** and locates an unpaid invoice with `balance_due = $500.00`.
2. Sales Manager clicks the invoice to view the invoice detail view (`/invoice/read/:id`).
3. System renders the invoice details displaying `Total: $500.00`, `Balance Due: $500.00`, `Status: unpaid`.
4. Sales Manager clicks the **"Add Payment"** / **"Record Payment"** button.
5. System displays the payment modal dialog.
6. Sales Manager enters `amount = 300.00`.
7. Sales Manager selects `paymentMode = "Bank Transfer"`.
8. Sales Manager inputs payment date (today) and reference number `ref = "TXN-001"`.
9. Sales Manager clicks **"Record Payment"** / **"Submit"**.
10. Backend validates `(amount > 0) AND (amount <= balance_due)` (BR2).
11. Backend updates invoice credit to `$300.00`, remaining balance to `$200.00`, and transitions status to `"partial"`.
12. System closes modal and refreshes the invoice view displaying `Status: partial` and `Balance Due: $200.00`.

---

### 2.5 Alternative Flows

#### Alternative Flow A3 — Overpayment Rejection (BR2 Violation)
- **Trigger Condition:** Sales Manager submits an amount exceeding current balance due (e.g., $600 on balance $500).
- **Flow Steps:**
  1. At Step 6 of Main Flow, user enters `amount = 600.00`.
  2. Sales Manager clicks **"Record Payment"**.
  3. System evaluates condition: `amount > balance_due`.
  4. System rejects transaction and renders alert: *"Payment exceeds outstanding balance"*.
  5. Modal remains open; invoice balance remains unchanged at `$500.00`.
- **Outcome:** Overpayment is rejected; ledger balance remains uncorrupted.

#### Alternative Flow A4 — Full Payment Settlement (BR3 Transition to "Paid")
- **Trigger Condition:** Sales Manager pays the exact remaining balance (e.g., $500 on balance $500).
- **Flow Steps:**
  1. At Step 6 of Main Flow, user enters exact balance: `amount = 500.00`.
  2. Sales Manager clicks **"Record Payment"**.
  3. Backend increments credit to `$500.00`, calculates `balance_due = $0.00`, and sets `paymentStatus = "paid"`.
  4. System updates UI: status badge becomes `"paid"`.
  5. The **"Add Payment"** button is disabled or hidden from view.
- **Outcome:** Invoice is fully settled; no further payments may be applied.

---

### 2.6 Exception Flows

#### Exception Flow E3 — Zero or Negative Payment Amount (BR1 Violation)
- **Trigger Condition:** Sales Manager inputs `amount <= 0` in payment dialog.
- **Flow Steps:**
  1. At Step 6 of Main Flow, user enters `amount = 0` or `amount = -50`.
  2. Sales Manager clicks **"Record Payment"**.
  3. Validator intercepts submission: *"Amount must be greater than 0"*.
  4. HTTP request is aborted or returns `HTTP 400 Bad Request`.
- **Outcome:** Zero/negative payments are rejected.

#### Exception Flow E4 — Payment Attempt Against Already Settled Invoice (BR3 Violation)
- **Trigger Condition:** Attempting to record a payment on an invoice with `paymentStatus == "paid"`.
- **Flow Steps:**
  1. User navigates to a fully settled invoice.
  2. UI disables or hides the **"Add Payment"** action button.
  3. If user attempts a forged API call (`POST /api/payment/create`), controller evaluates `currentInvoice.paymentStatus === 'paid'`.
  4. Backend rejects request with `HTTP 409 Conflict` or `HTTP 400 Bad Request` with message *"Cannot record payment: Invoice is already fully settled"*.
- **Outcome:** Duplicate revenue recognition and over-settlement are prevented.

---

### 2.7 Business Rules Referenced
- **BR1:** Payment amount must be strictly $> 0$.
- **BR2:** Payment is accepted if and only if `(amount > 0) AND (amount <= balance_due)`.
- **BR3:** Invoice status progression: `"unpaid"` $\rightarrow$ `"partial"` $\rightarrow$ `"paid"`. Payments on `"paid"` invoices are strictly prohibited.

