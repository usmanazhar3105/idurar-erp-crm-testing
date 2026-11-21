Created ENVIRONMENT.md

# Final Project Test Engineering & Quality Assurance Specification
**Course:** SE3002 Software Quality Engineering — FAST-NUCES  
**Target Application:** IDURAR ERP/CRM (v2.1.0)  
**Target Module:** Invoice and Payment Management  
**Architecture:** Node.js + Express.js, React.js (Vite), MongoDB Atlas, RESTful API  
**Environment:** Windows 10/11 64-bit (Native / Non-Docker)

---

## SECTION 1 — NATIVE INSTALLATION GUIDE (Windows, No Docker)

### a) Prerequisites and Download Locations

Install the following software prerequisites on Windows:

1. **Node.js v18 LTS (Long Term Support)**
   - Download the Windows 64-bit MSI installer from the official archive: [https://nodejs.org/dist/latest-v18.x/](https://nodejs.org/dist/latest-v18.x/) (Recommended: `node-v18.20.4-x64.msi`).
   - During installation, check the box **"Automatically install the necessary tools"** and ensure **"Add to PATH"** is selected.
2. **npm (Node Package Manager)**
   - Bundled automatically with Node.js v18 (version `10.x` or `9.x`).
3. **Git for Windows**
   - Download the 64-bit installer from: [https://git-scm.com/download/win](https://git-scm.com/download/win).
   - In the setup wizard, select **"Git from the command line and also from 3rd-party software"** and select **"Checkout Windows-style, commit Unix-style line endings"** (`core.autocrlf = true`).
4. **MongoDB Atlas Account (Free Cloud Cluster — M0 Sandbox)**
   - Sign up at: [https://cloud.mongodb.com](https://cloud.mongodb.com). No local MongoDB daemon or Docker engine is required.

---

### b) Step-by-Step Setup Commands

Execute the following commands in **Windows PowerShell** or **Command Prompt** (Run as Administrator if permission constraints apply).

#### 1. Clone the Upstream Repository
```powershell
cd D:\
git clone https://github.com/idurar/idurar-erp-crm.git
cd idurar-erp-crm
```

#### 2. Configure MongoDB Atlas Free Cluster
1. Log into your [MongoDB Atlas Dashboard](https://cloud.mongodb.com).
2. Click **"Build a Database"** and select the **M0 Shared (Free)** tier.
3. Choose the AWS cloud provider and select the region closest to you (e.g., `eu-west-1` or `ap-south-1`). Click **"Create Deployment"**.
4. **Security Quickstart — Database User**:
   - Username: `sqe_admin`
   - Password: `SqeAdminPassword2026!` (Save this securely)
   - Click **"Create Database User"**.
5. **Security Quickstart — Network Access**:
   - Click **"Add IP Access List Entry"**.
   - Select **"Allow Access from Anywhere"** (`0.0.0.0/0`) to allow access from dynamic residential and campus network connections.
   - Click **"Confirm"**.
6. **Retrieve Connection String**:
   - Go to **Database** > **Connect** > **Drivers** > **Node.js** (Version 5.5 or later).
   - Copy the connection string. It will follow this format:
     ```text
     mongodb+srv://sqe_admin:SqeAdminPassword2026!@cluster0.xxxx.mongodb.net/idurar-erp-crm?retryWrites=true&w=majority
     ```

#### 3. Environment Variable Configuration
Navigate to the `backend/` directory, copy the template configuration, and populate the required variables:

```powershell
cd D:\idurar-erp-crm\backend
Copy-Item tmp.variables.env .variables.env
```

Open `backend\.variables.env` in Notepad or VS Code and set the exact parameters:
```env
PORT=8888
DATABASE=mongodb+srv://sqe_admin:SqeAdminPassword2026!@cluster0.xxxx.mongodb.net/idurar-erp-crm?retryWrites=true&w=majority
JWT_SECRET=super_secret_jwt_key_sqe3002_fast_nuces_2026
KEY=cookie_session_secret_key_idurar_sqe
NODE_ENV=development
```

#### 4. Install Backend Dependencies & Seed System Data
```powershell
cd D:\idurar-erp-crm\backend
npm install
node setup/setup.js
```

**Technical Explanation of `node setup/setup.js`:**
The `setup.js` script initializes the MongoDB database:
- Establishes a Mongoose connection to the Atlas cluster using the `DATABASE` environment URI.
- Hashes the default administrator password using `bcrypt.js` with salt rounds.
- Inserts the super-admin document into the `admins` collection with credentials:
  - **Email:** `admin@demo.com`
  - **Password:** `admin123`
  - **Role:** `admin` (super-admin privileges)
- Initializes global application settings in the `settings` collection (base currency set to USD, default invoice tax policies, date formats, decimal separators).
- Seeds standard system lookup values, currencies, and roles so that invoice and payment generation do not trigger foreign key or lookup validation errors.

#### 5. Start Backend Server
```powershell
npm run dev
```
*Expected console output:*
```text
Server running on port: 8888
Database connected successfully
```

#### 6. Install Frontend Dependencies & Start Application
Open a **new** Windows PowerShell window:
```powershell
cd D:\idurar-erp-crm\frontend
npm install
npm run dev
```
*Expected console output:*
```text
  VITE v4.x.x  ready in 450 ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
```

#### 7. Verification of Running Application
1. Open a browser to [http://localhost:3000](http://localhost:3000).
2. The IDURAR ERP/CRM sign-in screen will appear.
3. Enter credentials:
   - **Email:** `admin@demo.com`
   - **Password:** `admin123`
4. Confirm redirection to the dashboard (`http://localhost:3000/dashboard`). Ensure navigation tabs for **Invoices**, **Clients**, and **Payments** are accessible in the left navigation panel.

---

### c) Seeding Initial Test Data (via REST API)

Run the following commands using Windows PowerShell to create the baseline entities required for testing.

#### Step 1: Authenticate and Capture Admin Token
```powershell
$loginBody = @{
    email    = "admin@demo.com"
    password = "admin123"
} | ConvertTo-Json

$loginResponse = Invoke-RestMethod -Uri "http://localhost:8888/api/login" -Method Post -Body $loginBody -ContentType "application/json"
$TOKEN = $loginResponse.result.token
$HEADERS = @{
    "Authorization" = "Bearer $TOKEN"
    "Content-Type"  = "application/json"
}
```

#### Step 2: Create "Test Client A"
```powershell
$clientBody = @{
    name    = "Test Client A"
    type    = "company"
    email   = "client.a@test.com"
    phone   = "+92-300-1234567"
    country = "Pakistan"
} | ConvertTo-Json

$clientResponse = Invoke-RestMethod -Uri "http://localhost:8888/api/client/create" -Method Post -Headers $HEADERS -Body $clientBody
$CLIENT_ID = $clientResponse.result._id
Write-Host "Created Client ID: $CLIENT_ID"
```

#### Step 3: Create Test Invoice for $500 with 2 Line Items
- Item 1: "Quality Assurance Audit", Quantity: 2, Price: 150 (Subtotal = $300)
- Item 2: "Test Automation Framework", Quantity: 1, Price: 200 (Subtotal = $200)
- Total = $500, Tax = 0%

```powershell
$dueDate = (Get-Date).AddDays(15).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")

$invoiceBody = @{
    client      = $CLIENT_ID
    expiredDate = $dueDate
    date        = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
    taxRate     = 0
    subTotal    = 500
    taxTotal    = 0
    total       = 500
    credit      = 0
    discount    = 0
    items       = @(
        @{
            itemName    = "Quality Assurance Audit"
            description = "Comprehensive unit and integration QA"
            quantity    = 2
            price       = 150
            total       = 300
        },
        @{
            itemName    = "Test Automation Framework"
            description = "Playwright test harness setup"
            quantity    = 1
            price       = 200
            total       = 200
        }
    )
} | ConvertTo-Json -Depth 5

$invoiceResponse = Invoke-RestMethod -Uri "http://localhost:8888/api/invoice/create" -Method Post -Headers $HEADERS -Body $invoiceBody
$INVOICE_ID = $invoiceResponse.result._id
Write-Host "Created Invoice ID: $INVOICE_ID"
```

#### Step 4: Verify Invoice Status and Balance
```powershell
$verifyResponse = Invoke-RestMethod -Uri "http://localhost:8888/api/invoice/read/$INVOICE_ID" -Method Get -Headers $HEADERS
$inv = $verifyResponse.result

Write-Host "Verification Results:"
Write-Host "Invoice Status: " $inv.paymentStatus
Write-Host "Invoice Total:  $" $inv.total
Write-Host "Credit / Paid:  $" $inv.credit
```
*Expected Assertions:*
- `$inv.paymentStatus` == `"unpaid"`
- `$inv.total` == `500`
- `$inv.credit` == `0` (Balance Due = `total - credit` = `500`)

---

### d) Reset Procedure Between Test Runs

To ensure test independence and prevent state contamination across test suites (Vitest, Playwright, k6), execute an automated database reset.

Create and execute the script at `tests/team/data/db-reset.js`:

```javascript
// D:\idurar-erp-crm\tests\team\data\db-reset.js
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../backend/.variables.env') });

const DB_URI = process.env.DATABASE;

async function resetDatabase() {
  if (!DB_URI) {
    console.error("FATAL: DATABASE URI not found in backend/.variables.env");
    process.exit(1);
  }

  try {
    console.log("Connecting to MongoDB Atlas for test teardown...");
    await mongoose.connect(DB_URI);
    const db = mongoose.connection.db;

    // Purge transactional and business entity collections only
    const collectionsToPurge = ['invoices', 'payments', 'clients', 'items', 'taxes'];

    for (const name of collectionsToPurge) {
      const exists = await db.listCollections({ name }).toArray();
      if (exists.length > 0) {
        const dropResult = await db.collection(name).deleteMany({});
        console.log(`[PURGED] Collection '${name}': Removed ${dropResult.deletedCount} documents.`);
      }
    }

    console.log("SUCCESS: Test isolation complete. Admin users, roles, and settings preserved.");
  } catch (err) {
    console.error("Database reset error:", err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

resetDatabase();
```

#### Running the Reset Script:
```powershell
node tests/team/data/db-reset.js
```

#### Alternative: One-Line mongosh Command
If using the MongoDB Shell CLI (`mongosh`):
```cmd
mongosh "mongodb+srv://cluster0.xxxx.mongodb.net/idurar-erp-crm" --username sqe_admin --password SqeAdminPassword2026! --eval "db.invoices.deleteMany({}); db.payments.deleteMany({}); db.clients.deleteMany({});"
```

---

### e) API Base URL and Authentication Procedure

- **API Base URL:** `http://localhost:8888/api`
- **Authentication Endpoint:** `POST http://localhost:8888/api/login`

#### 1. Example via `curl.exe` (Windows Command Prompt or PowerShell)
```cmd
curl.exe -X POST "http://localhost:8888/api/login" ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@demo.com\",\"password\":\"admin123\"}"
```

#### 2. Example via JavaScript `fetch` (Node.js / Playwright / Vitest)
```javascript
const response = await fetch("http://localhost:8888/api/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    email: "admin@demo.com",
    password: "admin123"
  })
});

const data = await response.json();
const token = data.result.token;
console.log("JWT Bearer Token:", token);
```

#### 3. Injecting Token into Subsequent API Requests
Pass the token in the standard HTTP `Authorization` header:
```http
POST /api/invoice/create HTTP/1.1
Host: localhost:8888
Authorization: Bearer <TOKEN>
Content-Type: application/json
```

---

## SECTION 2 — BASELINE GIT SETUP

Run the following commands in order within PowerShell to initialize your test engineering repository, lock the upstream baseline, and scaffold test suites:

### a) Clone Upstream and Record Exact Commit Hash
```powershell
git clone https://github.com/idurar/idurar-erp-crm.git
cd idurar-erp-crm
git log --oneline -1
```
*Sample Output:*
```text
9553f1a (HEAD -> master, origin/master) Merge pull request #340 from idurar/release
```

### b) Create and Switch to the Dedicated Team Branch
```powershell
git checkout -b team-tests
```

### c) Create the Standardized QA Directory Hierarchy
```powershell
New-Item -ItemType Directory -Force -Path `
  tests\team\unit, `
  tests\team\api, `
  tests\team\e2e, `
  tests\team\data, `
  tests\team\performance, `
  tests\team\security, `
  tests\team\mutation
```

### d) Create `tests/team/README.md`
```powershell
Set-Content -Path tests\team\README.md -Value @'
# IDURAR ERP/CRM QA Engineering Suite
**Course:** SE3002 Software Quality Engineering — FAST-NUCES  
**Module:** Invoice and Payment Management  

## Test Directory Mapping
- `unit/`: Unit tests (Vitest) validating tax calculation, subtotal arithmetic, and date boundary logic.
- `api/`: REST API integration tests (Playwright) validating status codes, JSON schemas, and authorization.
- `e2e/`: Browser end-to-end user journeys (Playwright) simulating Sales Manager and Viewer roles.
- `data/`: Seeding scripts, JSON payloads, and automated database teardown utilities (`db-reset.js`).
- `performance/`: Load, stress, and endurance test scenarios (k6).
- `security/`: OWASP ZAP passive scanning configurations and baseline policy rules.
- `mutation/`: Stryker mutation testing configuration and mutation score evaluations.
'@
```

### e) Update `.gitignore` to Avoid Tracking Logs and Upstream Test Artifacts
Append the test execution output artifacts to the root `.gitignore`:
```powershell
Add-Content -Path .gitignore -Value @'

# SQE Team Test Artifacts
.variables.env
test-results/
playwright-report/
.stryker-tmp/
reports/
coverage/
.scannerwork/
*.log
'@
```

### f) Create Initial Baseline Commit
```powershell
# Create .gitkeep files to ensure empty directories are committed
New-Item -ItemType File -Force -Path tests\team\unit\.gitkeep
New-Item -ItemType File -Force -Path tests\team\api\.gitkeep
New-Item -ItemType File -Force -Path tests\team\e2e\.gitkeep
New-Item -ItemType File -Force -Path tests\team\performance\.gitkeep
New-Item -ItemType File -Force -Path tests\team\security\.gitkeep
New-Item -ItemType File -Force -Path tests\team\mutation\.gitkeep

git add .
git commit -m "chore: add team test scaffold and baseline commit"
```

### g) Record Baseline and Push to GitHub
Create `TEST_BASIS.md` to document the repository baseline:
```powershell
$commitHash = (git log --oneline -1).Split(" ")[0]
$testBasisContent = @"
# Upstream Baseline Test Basis Record
- **Target Application:** IDURAR ERP/CRM
- **Upstream Repository:** https://github.com/idurar/idurar-erp-crm.git
- **License:** AGPL-3.0
- **Baseline Commit Hash:** $commitHash
- **Branch:** team-tests
- **Test Engineering Team:** FAST-NUCES SE3002 Student QA Group
- **Target Module:** Invoice and Payment Management
"@

Set-Content -Path TEST_BASIS.md -Value $testBasisContent
git add TEST_BASIS.md
git commit -m "docs: establish TEST_BASIS.md tracking upstream commit"

# Push to your team's GitHub repository
git remote add team-origin https://github.com/<your-team-org>/idurar-erp-crm-tests.git
git push -u team-origin team-tests
```

---

## SECTION 3 — FUNCTIONAL REQUIREMENTS TABLE

| ID | Workflow | Description | Priority (High/Med/Low) | Testable? (Yes/No) |
| :--- | :--- | :--- | :--- | :--- |
| **FR1** | W1 | System calculates and stores the correct total amount from line items on a valid invoice creation request. | High | Yes |
| **FR2** | W1 | System rejects invoice creation if any line item quantity or unit price is $\le 0$. | High | Yes |
| **FR3** | W1 | System rejects invoice creation if due date is not a valid future date. | Medium | Yes |
| **FR4** | W1 | System stores the invoice with status = `"unpaid"` and correct `balance_due` on successful creation. | High | Yes |
| **FR5** | W2 | System reduces the invoice `balance_due` by the exact payment amount on a valid payment. | High | Yes |
| **FR6** | W2 | System rejects payment if amount $\le 0$ or amount exceeds current `balance_due`. | High | Yes |
| **FR7** | W2 | System transitions invoice status from `"unpaid"` to `"paid"` when total payments equal the invoice total. | High | Yes |
| **FR8** | W1+W2 | System maintains a consistent invoice `balance_due` across sequential create and payment operations. | High | Yes |

---

## SECTION 4 — TEST BASIS DOCUMENT

### 4.1 Workflow 1 — Create Invoice

#### 1. Source of Expected Behaviour
- **Controller Implementation:** `backend/src/controllers/appControllers/invoiceController/create.js`
- **Data Model Definition:** `backend/src/models/appModels/Invoice.js`
- **API Route Definition:** `backend/src/routes/appRoutes/appApi.js` (`router.route('/invoice/create').post(...)`)
- **UI Form Component:** `frontend/src/modules/InvoiceModule/CreateInvoiceModule/`

#### 2. Preconditions
- A valid Client document exists in the MongoDB `clients` collection with a valid `_id`.
- The user is authenticated as an Admin (Sales Manager role) with a valid non-expired JWT.
- System tax settings exist in MongoDB (or explicit `taxRate: 0` is supplied).

#### 3. Postconditions
- A new document is inserted into the `invoices` collection with:
  - `total` = $\sum (\text{item.quantity} \times \text{item.price}) + \text{taxTotal} - \text{discount}$
  - `credit` = $0$
  - `paymentStatus` = `"unpaid"`
- An incremented invoice reference number (e.g. `INV-2026-0001`) is allocated.
- HTTP status `200 OK` is returned containing `{ success: true, result: { ... } }`.

#### 4. Shared Records Read and Written
- **Collection `clients`**: Read `_id`, `name`, `email`.
- **Collection `invoices`**: Written fields:
  - `client` (`ObjectId`, references `clients._id`)
  - `number` (`Number` / `String`)
  - `year` (`Number`)
  - `date` (`Date`)
  - `expiredDate` (`Date`)
  - `items` (`Array` of subdocuments: `itemName`, `description`, `quantity`, `price`, `total`)
  - `subTotal` (`Number`)
  - `taxRate` (`Number`)
  - `taxTotal` (`Number`)
  - `total` (`Number`)
  - `credit` (`Number`, initialized to 0)
  - `discount` (`Number`)
  - `paymentStatus` (`String`: enum `['unpaid', 'paid', 'partially']`)

#### 5. Applicable Business Rules
- **BR1 (Boundary — quantity/amount):** Any line item quantity must be $> 0$; unit price must be $> 0$.
- **BR4 (Boundary — due date):** `expiredDate` (due date) must be a valid future ISO-8601 date string relative to creation date.

#### 6. Recorded Test Basis Assumptions
- **Assumption A1.1:** IDURAR tracks outstanding balance dynamically via the difference `(total - credit)`. A newly created invoice must strictly initialize `credit: 0`, meaning `balance_due == total`.
- **Assumption A1.2:** In the absence of server-side schema constraints on negative numbers in early upstream releases, the backend must validate line item arithmetic before persistence; if the server accepts $\le 0$, the test suite will log an assertion defect against **BR1**.

---

### 4.2 Workflow 2 — Record Payment

#### 1. Source of Expected Behaviour
- **Controller Implementation:** `backend/src/controllers/appControllers/paymentController/create.js`
- **Data Model Definition:** `backend/src/models/appModels/Payment.js` and `backend/src/models/appModels/Invoice.js`
- **API Route Definition:** `backend/src/routes/appRoutes/appApi.js` (`router.route('/payment/create').post(...)`)
- **UI Form Component:** `frontend/src/modules/PaymentModule/CreatePaymentModule/`

#### 2. Preconditions
- The target invoice exists in the `invoices` collection with `paymentStatus != 'paid'`.
- The current outstanding balance (`total - credit`) is $> 0$.
- The user is authenticated with an Admin token.

#### 3. Postconditions
- A new document is inserted into the `payments` collection.
- The parent Invoice document in `invoices` is updated:
  - `credit` is incremented by `payment_amount`.
  - If `credit == total`, `paymentStatus` becomes `"paid"`.
  - If `0 < credit < total`, `paymentStatus` becomes `"partially"`.
- HTTP status `200 OK` is returned with `{ success: true, result: { ... } }`.

#### 4. Shared Records Read and Written
- **Collection `invoices`**: Read and updated:
  - Read: `total`, `credit`, `paymentStatus`.
  - Updated: `credit` (incremented), `paymentStatus` (transitioned).
- **Collection `payments`**: Written fields:
  - `number` (`Number` / `String`)
  - `client` (`ObjectId`, references `clients._id`)
  - `invoice` (`ObjectId`, references `invoices._id`)
  - `date` (`Date`)
  - `amount` (`Number`, payment value)
  - `paymentMode` (`ObjectId` / `String`)
  - `ref` (`String`, transaction reference)
  - `description` (`String`)

#### 5. Applicable Business Rules
- **BR1 (Boundary — quantity/amount):** Payment `amount` must be $> 0$. Values $\le 0$ must be rejected.
- **BR2 (Boolean decision — 2 conditions):** Payment accepted if and only if `(amount > 0) AND (amount <= balance_due)`. If either is false, return HTTP `400 Bad Request` or `422 Unprocessable Entity` and leave database unchanged.
- **BR3 (State change):** Transitions:
  - `credit == total` $\rightarrow$ `paymentStatus = "paid"`.
  - `credit < total` $\rightarrow$ `paymentStatus = "partially"`.
  - Additional payment against `paymentStatus == "paid"` must be rejected.

#### 6. Recorded Test Basis Assumptions
- **Assumption A2.1:** Overpayment is not credited to a client escrow account; it must be rejected at the API and UI layer without partial debit.
- **Assumption A2.2:** Payment operations must be atomic. If updating the `invoices` collection fails, the corresponding `payments` record must not remain orphaned in the database.

---

## SECTION 5 — TRACEABILITY MATRIX

| Requirement | Unit Test | API/Integration | E2E Browser | Usability | Security | Performance |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **FR1 (W1: Total Calculation)** | **Covered** | **Covered** | **Covered** | **Partial** | N/A | **Partial** |
| **FR2 (W1: Boundary $\le 0$ Item Check)** | **Covered** | **Covered** | **Covered** | **Covered** | **Partial** | N/A |
| **FR3 (W1: Future Due Date)** | **Covered** | **Covered** | **Covered** | **Covered** | N/A | N/A |
| **FR4 (W1: Unpaid Status & Balance)** | **Covered** | **Covered** | **Covered** | N/A | N/A | N/A |
| **FR5 (W2: Balance Reduction)** | **Covered** | **Covered** | **Covered** | N/A | N/A | **Covered** |
| **FR6 (W2: Reject Overpayment/Zero)** | **Covered** | **Covered** | **Covered** | **Covered** | **Covered** | N/A |
| **FR7 (W2: State Transition to Paid)** | **Covered** | **Covered** | **Covered** | **Partial** | N/A | N/A |
| **FR8 (W1+W2: Multi-step Consistency)**| N/A | **Covered** | **Covered** | N/A | **Covered** | **Covered** |

### Coverage Rationale for the Two Highest-Risk Requirements

1. **FR6 (System rejects payment if amount $\le 0$ or amount exceeds current balance due):**
   - *Risk:* Financial integrity violation. Accepting an invalid payment leads to negative account balances, erroneous accounting ledgers, and potential cash flow distortion.
   - *Strategy:* 
     - **Unit testing:** Validates the calculation function directly against equivalence partitions (negative values, zero, exact balance, balance + $0.01) and boundary values.
     - **API integration testing:** Submits edge-case JSON payloads directly to `POST /api/payment/create` to ensure the Express route rejects payloads before Mongoose persistence, preventing bypass of client-side validation.
     - **E2E testing:** Verifies that the React form disables or displays visual error tooltips when invalid input is typed.
     - **Security testing:** Asserts that parameter tampering on payment inputs cannot bypass authorization or inject malformed types.

2. **FR5 (System reduces the invoice balance_due by the exact payment amount on a valid payment):**
   - *Risk:* Data corruption and race conditions under concurrent updates. If two payments are submitted simultaneously or floating-point rounding errors occur, the invoice balance diverges from the ledger.
   - *Strategy:*
     - **Unit testing:** Verifies JavaScript floating-point precision (avoiding IEEE 754 precision bugs such as `0.1 + 0.2 !== 0.3`) using fixed decimal calculations.
     - **API integration testing:** Submits sequential and partial payments, asserting against database state after each call.
     - **Performance testing (k6):** Executes concurrent payment transactions against distinct and shared invoices to detect race conditions and verify that database lock handling preserves balance integrity under heavy server load.

---

## SECTION 6 — ENVIRONMENT SPECIFICATION DOCUMENT (`ENVIRONMENT.md`)

```markdown
# ENVIRONMENT.md — Test Environment Specification

**Course:** SE3002 Software Quality Engineering  
**Project:** IDURAR ERP/CRM Quality Engineering & Test Automation  
**Platform:** Windows 10 / Windows 11 (64-bit Architecture, No Docker)  

---

## 1. Core Runtime and Database Specification

| Component | Target Version | Verification Command | Environment Variable / Path |
| :--- | :--- | :--- | :--- |
| **Operating System** | Windows 10 / Windows 11 (x64) | `[System.Environment]::OSVersion.Version` | N/A |
| **Node.js Runtime** | `v18.20.4 LTS` (or v18.x) | `node --version` | `C:\Program Files\nodejs\node.exe` |
| **Package Manager** | `npm v10.7.0` (bundled) | `npm --version` | `C:\Program Files\nodejs\npm.cmd` |
| **Database** | MongoDB Atlas Cloud M0 (v7.0.x) | Connection test via driver | `DATABASE` in `backend/.variables.env` |
| **System Under Test** | IDURAR ERP/CRM `v2.1.0` | `node -p "require('./package.json').version"` | `backend/package.json` |

---

## 2. Testing Tools and Automation Frameworks

### 2.1 Vitest (Unit Testing)
- **Installation:**
  ```powershell
  npm install -D vitest
  ```
- **Verification Command:**
  ```powershell
  npx vitest --version
  ```
  *Expected Output:* `vitest/1.x.x` or `2.x.x`

### 2.2 Playwright (E2E & API Integration Testing)
- **Installation:**
  ```powershell
  npm install -D @playwright/test
  npx playwright install --with-deps chromium
  ```
- **Verification Command:**
  ```powershell
  npx playwright --version
  ```
  *Expected Output:* `Version 1.45.x` (or newer)

### 2.3 Stryker Mutator (Mutation Testing)
- **Installation:**
  ```powershell
  npm install -D @stryker-mutator/core @stryker-mutator/vitest-runner
  ```
- **Verification Command:**
  ```powershell
  npx stryker --version
  ```
  *Expected Output:* `@stryker-mutator/core: 8.x.x`

### 2.4 SonarQube Community Edition (Static Code Analysis)
- **Prerequisite:** OpenJDK 17 or Eclipse Temurin 17 (Required by SonarQube Server on Windows).  
  Verify Java: `java -version`
- **Download Link:** https://www.sonarsource.com/products/sonarqube/downloads/
- **Local Startup:**
  Extract zip to `C:\sonarqube` and run:
  ```cmd
  C:\sonarqube\bin\windows-x86-64\StartSonar.bat
  ```
- **SonarScanner CLI Installation:**
  Download SonarScanner CLI for Windows, extract to `C:\sonar-scanner`, and add `C:\sonar-scanner\bin` to Windows `PATH`.
- **Verification Command:**
  ```powershell
  sonar-scanner --version
  ```
  *Expected Output:* `SonarScanner 5.x.x` / `SonarQube server 10.x.x`

### 2.5 k6 (Performance & Load Testing)
- **Installation:** Download Windows `.msi` from https://k6.io/docs/get-started/installation/ or install via Windows Package Manager:
  ```powershell
  winget install k6 --source winget
  ```
- **Verification Command:**
  ```powershell
  k6 version
  ```
  *Expected Output:* `k6 v0.50.x (windows/amd64)`

### 2.6 OWASP ZAP (Dynamic Application Security Testing)
- **Installation:** Download Windows 64-bit installer from https://www.zaproxy.org/download/
- **Default Installation Path:** `C:\Program Files\ZAP\Zed Attack Proxy\zap.bat`
- **Verification Command:**
  ```powershell
  & "C:\Program Files\ZAP\Zed Attack Proxy\zap.bat" -version
  ```
  *Expected Output:* `OWASP ZAP 2.15.x`

---

## 3. Known Windows-Specific Issues and Engineered Fixes

1. **PowerShell Script Execution Policy (`PSSecurityException`)**
   - *Problem:* Running `npm run`, `npx`, or local activation scripts throws `File ... cannot be loaded because running scripts is disabled on this system`.
   - *Fix:* Execute in administrative or user PowerShell:
     ```powershell
     Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force
     ```

2. **Windows Port Locks (Orphan Node.js Processes on 8888 or 3000)**
   - *Problem:* Backend crashes with `Error: listen EADDRINUSE: address already in use :::8888`.
   - *Fix:* Kill any lingering process bound to the port:
     ```powershell
     Get-Process -Id (Get-NetTCPConnection -LocalPort 8888).OwningProcess | Stop-Process -Force
     Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process -Force
     ```

3. **Git Line Endings (CRLF vs. LF)**
   - *Problem:* Stryker and SonarQube miscalculate line diffs or fail regex matchers due to Windows `\r\n` line breaks.
   - *Fix:* Enforce input normalization:
     ```powershell
     git config --global core.autocrlf true
     ```

4. **Long Paths in Windows File System**
   - *Problem:* Deeply nested `node_modules` paths in React frontend cause `ENAMETOOLONG`.
   - *Fix:* Enable Windows long paths via PowerShell (Admin):
     ```powershell
     New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "LongPathsEnabled" -Value 1 -PropertyType DWORD -Force
     ```
```

---

### Verification Summary of Created Workspace Files
The local workspace has been initialized with the following structure:
- Root files: [ENVIRONMENT.md](file:///d:/sqe%20project/ENVIRONMENT.md), [TEST_BASIS.md](file:///d:/sqe%20project/TEST_BASIS.md), [.gitignore](file:///d:/sqe%20project/.gitignore)
- Team test scaffolding: [tests/team/README.md](file:///d:/sqe%20project/tests/team/README.md)
- Reset utility: [tests/team/data/db-reset.js](file:///d:/sqe%20project/tests/team/data/db-reset.js)
- Test suite directories: `unit/`, `api/`, `e2e/`, `performance/`, `security/`, `mutation/`