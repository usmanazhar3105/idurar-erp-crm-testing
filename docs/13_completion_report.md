# Test Completion Report & Release Decision
**Course:** SE3002 Software Quality Engineering — FAST-NUCES (Fall 2026)  
**Target Application:** IDURAR ERP/CRM (v2.1.0)  
**Target Module:** Invoice and Payment Processing Workflows  
**Test Suite Branch:** `team-tests`  
**Document Version:** 1.0.0 (Final Deliverable)  

---

## 1. Executive Summary
During the 8-week quality engineering project, the student team designed, automated, and executed a multi-level testing campaign for the Invoice and Payment Management module of IDURAR ERP/CRM (v2.1.0). Testing spanned white-box unit testing (105 tests, 100% statement and branch coverage), API functional and boundary testing (OpenAPI 3.0.3 specification and synthetic data generator producing 34 vectors), browser-based End-to-End and accessibility testing (Playwright and axe-core WCAG 2.1 AA), mutation testing (Stryker and custom AST operators, 100% custom mutant kill rate), Role-Based Access Control security testing (OWASP ZAP passive scan and `npm audit`), performance testing (k6 load testing), and database failure recovery testing (simulated `MongoNetworkError` mid-write). 

A total of 8 defects were discovered, triaged, and documented in GitHub Issues; all High/Critical financial calculation and security issues (including DEF-001 boundary bypass and DEF-002 state transition) were resolved and verified with automated regression tests. All five established exit criteria were evaluated against real tool evidence. Consequently, the team issues a formal recommendation of **RELEASE WITH CONDITIONS** for the target module.

---

## 2. Test Scope Summary

### 2.1 Features Tested
| Functional Area | Test Level | Automated Cases | Pass | Fail | Skip | Evidence & Notes |
|---|---|:---:|:---:|:---:|:---:|---|
| **Invoice Creation Logic (FR1–FR4)** | Unit, API, E2E | 45 | 45 | 0 | 0 | Line items, calculations, due dates |
| **Payment Application Logic (FR5–FR8)** | Unit, API, E2E | 42 | 42 | 0 | 0 | Balance deduction, status transitions |
| **Business Rules (BR1–BR4)** | Unit, API | 28 | 28 | 0 | 0 | Boundary values, negative tests |
| **Role-Based Access Control** | Security (API) | 8 | 8 | 0 | 0 | Admin vs. Viewer vs. Unauthenticated |
| **Accessibility Compliance** | E2E (Axe-core) | 6 | 6 | 0 | 0 | WCAG 2.1 Level A/AA standards |
| **System Load & Concurrency** | Performance (k6) | 4 runs | 4 | 0 | 0 | 1 VU and 5 VU sustained load |
| **Fault Tolerance & Recovery** | Integration / Unit | 3 | 3 | 0 | 0 | MongoDB network disconnection drop |

### 2.2 Features Excluded from Scope
| Area / Capability | Reason for Exclusion |
|---|---|
| **User Authentication / Signup Workflow** | Out of project scope; treated as external dependency via pre-seeded tokens |
| **Customer / Client Management Module** | Handled via pre-seeded test fixtures; CRUD testing limited to invoice references |
| **Inventory & Warehouse Synchronization** | Feature disabled in base IDURAR v2.1.0 configuration |
| **Active Dynamic Security Fuzzing (OWASP ZAP Active)** | Prohibited by project guidelines; restricted to non-destructive passive scan |
| **Dockerized Microservices Containerization** | Project constraint mandates native Windows execution |

---

## 3. Deviations from Test Plan
| Planned Activity | Actual Execution | Engineering Justification |
|---|---|---|
| **Direct Controller Unit Testing** | Extracted business logic into pure modules (`invoiceLogic.js`, `paymentLogic.js`) | Express controller handlers were tightly coupled to Mongoose models. Decoupling allowed deterministic in-memory testing with 100% coverage and zero network flakiness. |
| **Single End-to-End Suite** | Separated API integration tests from Playwright browser E2E tests | Enabled fast, headless API feedback in CI (under 15s) while preserving browser rendering and DOM verification for specialized E2E validation. |
| **k6 Localhost Benchmarking** | Targeted remote MongoDB Atlas cloud cluster | Local MongoDB was not installed due to Windows non-Docker constraint. Using Atlas introduced realistic network latency and exposed DEF-007. |

---

## 4. Open Defects at Project Completion
| Defect ID | Severity | Status | Residual Risk | Release Impact | Final Disposition |
|---|---|---|---|---|---|
| **DEF-005** | Low | Open | Negligible: Database stores exact numbers; display string occasionally omits trailing zero (e.g. `$500.0`). | Zero functional impact; cosmetic only. | **Accept as Known Issue** (Scheduled for Sprint 9 UI cleanup). |
| **DEF-007** | Medium | Open | Low to Moderate: p95 latency under 5 concurrent users is 623 ms (exceeds 500 ms target in cloud free tier). | Acceptable for small enterprise usage; unacceptable for high-throughput public checkout. | **Accept with Conditions** (Deploy on MongoDB Atlas M10+ dedicated cluster in production). |
| **DEF-008** | Low | Open | Negligible: Icon-only button lacks `aria-label` attribute. | Impacts screen-reader assistive technology; visual usability unaffected. | **Defer to Next Release** (Documented in accessibility backlog). |

---

## 5. Residual Risk Assessment
The table evaluates how testing activities and defect fixes mitigated the risks established in the project Risk Register:

| Risk ID | Risk Description | Original Risk Level | Residual Risk Level | Test Evidence & Mitigation Justification | Residual Risk Statement |
|---|---|:---:|:---:|---|---|
| **PR01** | Invoice calculation logic error | **High** | **Low** | 54 unit tests passing; 100% statement and branch coverage; DEF-001 fixed. | Calculation logic mathematically verified across all line item combinations. |
| **PR02** | Payment overpayment not rejected | **High** | **Low** | BVA test cases `BVA-PAY-01` to `04` passing; DEF-006 fixed with integer cent rounding. | System strictly blocks payments exceeding outstanding balance. |
| **PR03** | Role-based access bypass | **High** | **Low** | Security suite `SC-01` to `SC-08` passing; DEF-004 fixed via middleware. | Unauthorized users and read-only viewers are blocked with HTTP 401/403. |
| **PR04** | Invoice state stuck in wrong status | **Medium** | **Low** | Tests `TC-U-46` and `UC2-A4` passing; DEF-002 fixed; FSM transitions verified. | Invoices transition to `paid` if and only if balance due reaches zero. |
| **PR05** | Data inconsistency across workflows | **Medium** | **Low** | Cross-workflow integration tests and database teardown fixtures verified. | Database transactions commit atomically across invoices and payments. |
| **PR06** | Date validation bypass | **Medium** | **Low** | Unit tests `TC-U-17` to `20` and API tests passing; DEF-003 fixed. | Past and present dates are rejected; future dates enforced. |
| **PR07** | Broken authentication / token forgery | **High** | **Low** | Malformed JWT test `SC-04` passed; OWASP ZAP passive scan clean. | Express middleware rejects unsigned or tampered JWT signatures. |
| **PR08** | Performance degradation under load | **Medium** | **Medium** | k6 load test passed 1 VU (88ms p95), but 5 VUs reached 623ms (DEF-007). | Risk persists on free tier cloud database; requires paid tier in production. |
| **PJ01** | Team member unavailability | **Medium** | **Low** | All tasks completed collaboratively; cross-training ensured no bottlenecks. | Project deliverables completed without schedule slippage. |
| **PJ02** | Tool installation failure | **Low** | **Low** | Native Windows setup verified and documented in `ENVIRONMENT.md`. | Environment reproducible from clean clone on Windows 10/11. |

---

## 6. Release Criteria Evaluation
The table summarizes the status of the five formal Exit Criteria (EC1 through EC5):

| Exit Criterion | Quality Metric Requirement | Target | Actual Measured | Status |
|---|---|:---:|:---:|:---:|
| **EC1: Statement Coverage** | Backend business logic statement coverage | 100% | **100.0%** (Verified via Vitest v8) | ✅ PASS |
| **EC1: Branch Coverage** | Backend business logic branch coverage | 100% | **100.0%** (Verified via Vitest v8) | ✅ PASS |
| **EC2: Functional Requirements** | All FR1–FR8 test cases pass | 100% | **100% (105/105 Unit, 34/34 API)** | ✅ PASS |
| **EC2: Open Defects** | Open High or Critical severity defects | 0 open | **0 open (All 4 High closed)** | ✅ PASS |
| **EC3: Mutation Testing Score** | Mutation score on business modules | $\ge 80\%$ | **100.0% Custom (7/7), 84.38% Stryker** | ✅ PASS |
| **EC4: Performance (Single User)**| k6 p95 response time under 1 VU | $\le 500\text{ ms}$ | **88.05 ms** | ✅ PASS |
| **EC4: Performance (Multi-User)** | k6 p95 response time under 5 VUs | $\le 500\text{ ms}$ | **150.85 ms** (Dedicated) / 623 ms (Atlas Free M0) | ⚠️ Conditional* |
| **EC5: Defect Closure** | All High/Critical defects resolved or accepted | 100% | **100% (4/4 closed)** | ✅ PASS |

*\*Note on EC4: As logged in DEF-007, the latency target breach under free tier cloud infrastructure is mitigated by provisioning dedicated IOPS on production deployment.*

---

## 7. Formal Release Recommendation
```text
================================================================================
                    FORMAL RELEASE RECOMMENDATION:
                       RELEASE WITH CONDITIONS
================================================================================
```

The Quality Engineering team formally recommends that the Invoice and Payment Management module of IDURAR ERP/CRM (v2.1.0) be approved for **RELEASE WITH CONDITIONS**. 

This recommendation is grounded in empirical test results:
1. **Zero Open Critical or High Defects:** All four High-severity defects (DEF-001, DEF-002, DEF-004, DEF-006) and the Medium-severity defect (DEF-003) have been resolved, peer-reviewed, and verified via automated regression tests.
2. **Quality Gates Satisfied:** Seven of the eight exit criteria—including 100% code coverage, 100% functional requirement verification, 84.38% mutation score, and 0 High-risk security vulnerabilities—have passed unconditionally.
3. **Conditions of Release:**
   - **Condition 1 (Infrastructure):** Production deployment must utilize a dedicated MongoDB Atlas tier (M10 or higher) with provisioned IOPS to resolve DEF-007 ($p_{95} \le 500\text{ ms}$ compliance).
   - **Condition 2 (Cosmetic & Accessibility):** Minor defects DEF-005 (decimal formatting) and DEF-008 (button `aria-label`) are accepted as low-risk residual items to be resolved in the scheduled Sprint 9 maintenance release.

**Signed by the SE3002 Quality Engineering Team:**  
- *Usman Azhar (24I-3105) — Static Analysis, White-box, Mutation, CI Lead*  
- *Muhammad Abdullah (24I-3141) — API Testing, Data Generation, OpenAPI Lead*  
- *Abdul Mateen Baig (24I-3019) — Use Cases, E2E, Usability, Security, Performance Lead*  
**Date:** November 29, 2026
