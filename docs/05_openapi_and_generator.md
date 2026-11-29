# SE3002 Software Quality Engineering — Final Project
## Specification-Based Test Generation & OpenAPI Test Suite
**Target System:** IDURAR ERP/CRM (v2.1.0)  
**Target Module:** Invoice and Payment Management  
**Focus Scope:** Workflow 1 (Create Invoice), Workflow 2 (Record Payment), BR1–BR4  
**Tools:** OpenAPI 3.0.3, js-yaml, Custom Node.js Test Data Generator, Playwright API Test Runner  
**Operating Environment:** Windows 10/11 (Native, Non-Docker)

---

## 1. Purpose of the OpenAPI Specification

In black-box and integration testing, formal specifications act as the authoritative contract for system behavior. Because IDURAR ERP/CRM is an open-source system with limited formal architectural documentation, reverse-engineering an **OpenAPI 3.0.3 Specification** (`tests/team/data/openapi.yaml`) serves critical software engineering objectives:
1. **Unambiguous Constraint Definition:** Encodes system business rules directly into schema metadata (e.g., `exclusiveMinimum: true` for BR1, future date formats for BR4, enum constraints for currencies and payment modes).
2. **Single Source of Truth:** Unifies developer expectations, validation logic, and test suites under an industry-standard format.
3. **Automated Test Generation:** Serves as the machine-readable input for our custom test data generator (`tests/team/data/generator.js`), eliminating manual test data creation and ensuring mathematical coverage of boundary conditions.

---

## 2. Generator Mechanics: Automated EP and BVA Synthesis

The test data generator (`generator.js`) uses AST parsing via `js-yaml` to inspect `components.schemas` and automatically generate black-box test cases:

```
+---------------------------------------+
| tests/team/data/openapi.yaml          |
+---------------------------------------+
                   |
                   v
+---------------------------------------+
| loadSpec() via js-yaml                |
+---------------------------------------+
                   |
                   v
+---------------------------------------+
| extractConstraints(schema)            |
| (minimum, minItems, enum, format...)  |
+---------------------------------------+
         /                      \
        v                        v
+-----------------------+ +-----------------------+
| generateEPClasses()   | | generateBVAValues()   |
| - Valid partitions    | | - At boundary (0)     |
| - Invalid partitions  | | - Below boundary (-1) |
| - Type/format checks  | | - Above boundary (.01)|
+-----------------------+ +-----------------------+
         \                      /
          v                    v
+---------------------------------------+
| generateTestCases()                   |
| Assemble complete request payloads    |
+---------------------------------------+
                   |
                   v
+---------------------------------------+
| tests/team/data/                      |
| generated-test-data.json (31 Cases)   |
+---------------------------------------+
```

---

## 3. Equivalence Partitioning (EP) Classes Table

| Schema / Field | Constraint in OpenAPI | Partition Type | Partition Description | Concrete Test Value | Expected HTTP Status |
| :--- | :--- | :---: | :--- | :--- | :---: |
| **LineItem.qty** | `minimum: 0, exclusiveMinimum: true` | Valid | Positive real number | `10` | 200 OK |
| **LineItem.qty** | `minimum: 0, exclusiveMinimum: true` | Invalid | Zero quantity (violates BR1) | `0` | 400 Bad Request |
| **LineItem.qty** | `minimum: 0, exclusiveMinimum: true` | Invalid | Negative quantity (violates BR1) | `-5` | 400 Bad Request |
| **LineItem.price** | `minimum: 0, exclusiveMinimum: true` | Valid | Positive monetary unit price | `25.00` | 200 OK |
| **LineItem.price** | `minimum: 0, exclusiveMinimum: true` | Invalid | Zero price (violates BR1) | `0` | 400 Bad Request |
| **Invoice.due_date** | `format: date (future)` | Valid | Strictly future date (BR4) | `2027-06-30` | 200 OK |
| **Invoice.due_date** | `format: date (future)` | Invalid | Past date (violates BR4) | Yesterday (`2026-11-20`) | 400 Bad Request |
| **Invoice.due_date** | `format: date (future)` | Invalid | Malformed non-date string | `'not-a-date'` | 400 Bad Request |
| **Invoice.items** | `minItems: 1` | Valid | Non-empty line items array | 2 items array | 200 OK |
| **Invoice.items** | `minItems: 1` | Invalid | Empty line items array | `[]` | 400 Bad Request |
| **Invoice.currency** | `enum: [USD, EUR, GBP, PKR]` | Valid | Permitted currency string | `'USD'`, `'EUR'`, `'PKR'` | 200 OK |
| **Invoice.currency** | `enum: [USD, EUR, GBP, PKR]` | Invalid | Unpermitted currency string | `'JPY'` | 400 Bad Request |
| **Payment.amount** | `minimum: 0, exclusiveMinimum: true` | Valid | Standard positive partial payment | `300.00` | 200 OK |
| **Payment.amount** | `minimum: 0, exclusiveMinimum: true` | Valid | Exact full settlement payment | `500.00` | 200 OK |
| **Payment.amount** | `minimum: 0, exclusiveMinimum: true` | Invalid | Zero amount (violates BR1) | `0` | 400 Bad Request |
| **Payment.amount** | `minimum: 0, exclusiveMinimum: true` | Invalid | Negative amount (violates BR1) | `-100.00` | 400 Bad Request |
| **Payment.amount** | Dynamic invoice balance due | Invalid | Overpayment ($600 on balance $500) | `600.00` | 400 Bad Request |
| **Payment.mode** | `enum: [Cash, Bank Transfer, ...]` | Valid | Permitted payment mode | `'Bank Transfer'`, `'Cheque'` | 200 OK |
| **Payment.mode** | `enum: [Cash, Bank Transfer, ...]` | Invalid | Unpermitted payment mode | `'Bitcoin'` | 400 Bad Request |
| **Payment.invoice** | State validation (BR3) | Invalid | Payment against paid invoice | Pre-settled Invoice ID | 409 Conflict |

---

## 4. Boundary Value Analysis (BVA) Points Table

| Schema / Field | Boundary Description | BVA Point Position | Test Input Value | Validity | Expected Result |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **LineItem.qty** | Exclusive minimum ($> 0$) | Below / At Boundary | `qty = 0` | Invalid | 400 Bad Request |
| **LineItem.qty** | Exclusive minimum ($> 0$) | Just Above Boundary | `qty = 0.01` | Valid | 200 OK |
| **LineItem.qty** | High-precision boundary | Just Above Boundary | `qty = 0.001` | Valid | 200 OK |
| **LineItem.price** | Exclusive minimum ($> 0$) | Below / At Boundary | `price = 0` | Invalid | 400 Bad Request |
| **LineItem.price** | Exclusive minimum ($> 0$) | Just Above Boundary | `price = 0.01` | Valid | 200 OK |
| **Invoice.due_date** | Future date boundary | Below Boundary | Yesterday (`2026-11-20`) | Invalid | 400 Bad Request |
| **Invoice.due_date** | Future date boundary | At Boundary | Today (`2026-11-21`) | Invalid | 400 Bad Request |
| **Invoice.due_date** | Future date boundary | Just Above Boundary | Tomorrow (`2026-11-22`)| Valid | 200 OK |
| **Payment.amount** | Exclusive minimum ($> 0$) | Below / At Boundary | `amount = 0` | Invalid | 400 Bad Request |
| **Payment.amount** | Exclusive minimum ($> 0$) | Just Above Boundary | `amount = 0.01` | Valid | 200 OK |
| **Payment.amount** | Outstanding balance ($500$) | Just Below Boundary | `amount = 499.99` | Valid | 200 OK (Partial) |
| **Payment.amount** | Outstanding balance ($500$) | Exactly At Boundary | `amount = 500.00` | Valid | 200 OK (Paid) |
| **Payment.amount** | Outstanding balance ($500$) | Just Above Boundary | `amount = 500.01` | Invalid | 400 Bad Request |

---

## 5. Total Test Cases Generated Summary

Executing `node tests/team/data/generator.js` yields **31 automated test cases**:

| Module Schema | Equivalence Partitioning (EP) | Boundary Value Analysis (BVA) | Total Test Cases |
| :--- | :---: | :---: | :---: |
| **InvoiceCreateRequest** | 10 | 8 | **18** |
| **PaymentCreateRequest** | 8 | 5 | **13** |
| **Total Test Suite** | **18** | **13** | **31** |

---

## 6. Constraint Change Impact Analysis

When business specifications change, maintaining tests manually is error-prone. The generator dynamically recalculates boundary points when `openapi.yaml` is modified:

### 6.1 Change 1: Adding Maximum Payment Amount Ceiling
- **Specification Delta:** Added `maximum: 10000` to `PaymentCreateRequest.amount`.
- **Generated Test Delta:** 3 new BVA boundary test cases:
  - `BVA-PAY-06`: `amount = 9999.99` (Valid — just below limit)
  - `BVA-PAY-07`: `amount = 10000.00` (Valid — exactly at limit)
  - `BVA-PAY-08`: `amount = 10000.01` (Invalid — exceeds ceiling)
- **Unaffected Cases:** Existing lower-bound BVA tests (`0`, `0.01`, `500.00`) remain identical.

### 6.2 Change 2: Increasing Line Items Minimum Count
- **Specification Delta:** Changed `InvoiceCreateRequest.items.minItems` from `1` to `2`.
- **Generated Test Delta:**
  - `EP-INV-07` (`items: []`) remains invalid.
  - New test `EP-INV-11` (`items: [ { one item } ]`) is automatically produced as an invalid test case.
  - Baseline `EP-INV-01` (2 items) remains valid without modification.

---

## 7. Consumption by Automated API Tests

The Playwright integration test suite (`tests/team/api/invoice-api.test.js`) reads `generated-test-data.json` directly at runtime:
1. Iterates through the test case objects.
2. Authenticates as an Admin user and attaches `Authorization: Bearer <JWT>`.
3. Dispatches HTTP POST requests to `http://localhost:8888/api/invoice/create` or `/payment/create`.
4. Validates HTTP status codes (`200`, `400`, `409`) against the `expectedStatus` field.
5. Verifies database state mutations via subsequent GET operations.

---

## 8. Known Limitations of the Generator

1. **Relational Context Agnosticism:** The generator parses isolated schema schemas; it cannot automatically query MongoDB to discover valid foreign key `client` ObjectIds without pre-seeded fixtures.
2. **Dynamic Cross-Field Math:** While simple arithmetic boundaries (e.g. `amount <= balance_due`) are captured via parameter templates, complex cross-field dependencies (such as line item discount combinations) require explicit scenario configuration.
3. **No Automatic Schema Inference from Controller Code:** The generator is forward-engineering from OpenAPI YAML; discrepancies between the YAML contract and unvalidated legacy Express controllers must be caught as test failures.

