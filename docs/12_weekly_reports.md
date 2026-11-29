# Weekly Progress Reports & Monitoring Dashboard
**Course:** SE3002 Software Quality Engineering — FAST-NUCES (Fall 2026)  
**Target Application:** IDURAR ERP/CRM (v2.1.0)  
**Target Module:** Invoice and Payment Processing  
**Test Suite Branch:** `team-tests`  
**Tracking Period:** 8 Weeks (Academic Project Lifecycle)  

---

## 1. Weekly Progress Monitoring Framework

In accordance with course test management guidelines, this document tracks planned vs actual engineering progress across all 8 weeks. 

> [!IMPORTANT]
> The **"Actual Hours / Output"** columns are left blank as a template for the team members to fill in directly from their real personal time logs and commit histories before the final viva.

---

### Week 1: Environment Baseline & Scope Definition
**Period:** Week 1 of 8 | **Dates:** Oct 06 – Oct 12, 2026  
**Focus:** Repository registration, environment setup, requirement scoping (FR1–FR8), business rules (BR1–BR4).

| Activity / Task | Planned Deliverable | Planned Effort | Actual Effort / Log | Deviation | Control Action | Owner |
|---|---|:---:|:---:|---|---|:---:|
| Select target MIS & register repo | Repository registered in section sheet | 4 hrs | | None | Registered on schedule | All |
| Native Windows setup & verification | Node.js v18 LTS, npm, MongoDB Atlas M0 cluster | 6 hrs | | Path spaces in directory | Quote all paths in scripts | Mateen |
| Scope & test basis documentation | `docs/01_setup_and_scope.md`, `TEST_BASIS.md` | 8 hrs | | Baseline commit hash confusion | Cloned upstream and pinned verified hash | All |
| Baseline commit & repo scaffold | Initialize repo and branch `team-tests` | 4 hrs | | None | Established clean branch | Usman |

---

### Week 2: Test Plan, Quality Metrics & Static Analysis
**Period:** Week 2 of 8 | **Dates:** Oct 13 – Oct 19, 2026  
**Focus:** Master Test Plan, 5x5 Risk Register, Exit Criteria, SonarQube static analysis, CFG and cyclomatic complexity.

| Activity / Task | Planned Deliverable | Planned Effort | Actual Effort / Log | Deviation | Control Action | Owner |
|---|---|:---:|:---:|---|---|:---:|
| Master test plan & 3-point estimation | `docs/02_test_plan_and_risk_register.md` | 8 hrs | | Risk estimation calibration | Reviewed against IEEE 829 standards | All |
| 5x5 Risk register (8 product + 2 project) | Product/Project risks scored ($L \times I$) | 6 hrs | | Initial impact underestimated | Recalibrated financial transaction risks | Mateen |
| SonarQube configuration & scanning | `sonar-project.properties`, `docs/03_static_analysis.md` | 8 hrs | | Sonar token permissions | Created dedicated local service token | Usman |
| CFG & cyclomatic complexity calculation | Hand-calculated $V(G)$ vs SonarQube metrics | 6 hrs | | Discrepancy on nested ternary | Decomposed compound decision expressions | Usman |

---

### Week 3: White-Box Unit Testing & MC/DC Vector Design
**Period:** Week 3 of 8 | **Dates:** Oct 20 – Oct 26, 2026  
**Focus:** Vitest unit test suite, Multiple Condition Coverage (MCC) tables, MC/DC pair selection, 100% statement & branch coverage.

| Activity / Task | Planned Deliverable | Planned Effort | Actual Effort / Log | Deviation | Control Action | Owner |
|---|---|:---:|:---:|---|---|:---:|
| Invoice business logic unit tests | `tests/team/unit/invoice.test.js` (TC-U-01 to 33) | 10 hrs | | Floating point rounding issues | Implemented 2-decimal precision normalization | Usman |
| Payment business logic unit tests | `tests/team/unit/payment.test.js` (TC-U-34 to 57) | 10 hrs | | Zero payment boundary accepted (DEF-001) | Logged defect DEF-001; created PR #9 | Usman |
| MCC truth tables & MC/DC pair analysis | `docs/04_whitebox_unit_tests.md`, `payment_mcdc.test.js` | 8 hrs | | Independence proof verification | Verified minimal orthogonal pairs | Usman |
| V8 100% coverage gate enforcement | `backend/vitest.config.ts` (100% threshold) | 4 hrs | | Branch coverage dropped on defaults | Added unit tests for fallback parameter states | Usman |

---

### Week 4: OpenAPI Contract & Automated Test Data Generation
**Period:** Week 4 of 8 | **Dates:** Oct 27 – Nov 02, 2026  
**Focus:** OpenAPI 3.0.3 contract specification, automated generator script, EP partitions, 3-point BVA vectors.

| Activity / Task | Planned Deliverable | Planned Effort | Actual Effort / Log | Deviation | Control Action | Owner |
|---|---|:---:|:---:|---|---|:---:|
| Author OpenAPI 3.0.3 contract spec | `tests/team/data/openapi.yaml` | 8 hrs | | Schema constraints missing in upstream | Derived strict constraints from BR1–BR4 | Abdullah |
| Automated test data generator | `tests/team/data/generator.js` | 12 hrs | | Exclusive minimum 3-point BVA | Implemented -0.01, 0.00, +0.01 vector logic | Abdullah |
| Test datasets generation | `tests/team/data/generated-test-data.json` | 4 hrs | | None | Generated 34 comprehensive test cases | Abdullah |
| Dynamic 2-constraint change demo | `tests/team/data/demo-constraint-change.js` | 6 hrs | | None | Demonstrated +4 vector increase | Abdullah |

---

### Week 5: API Integration & Cross-Workflow Verification
**Period:** Week 5 of 8 | **Dates:** Nov 03 – Nov 09, 2026  
**Focus:** Playwright API test runner, data-driven execution, idempotency verification, rejection read-back.

| Activity / Task | Planned Deliverable | Planned Effort | Actual Effort / Log | Deviation | Control Action | Owner |
|---|---|:---:|:---:|---|---|:---:|
| Data-driven API integration suite | `tests/team/api/invoice-api.test.js` | 12 hrs | | Viewer token fallback simulation | Made viewer login strictly assert 200 OK | Abdullah |
| EP-PAY-08 pre-settled invoice test | Automated creation & full settlement before test | 4 hrs | | Target invoice state prerequisite | Created dynamic settlement fixture | Abdullah |
| Idempotency & duplicate payment guard | `IDEM-01` idempotency test | 6 hrs | | Double deduction risk on retry | Added shared invoice balance read-back | Abdullah |
| Rejection read-back verification | Shared invoice balance persistence check | 4 hrs | | None | Asserted credit remains unchanged on 400 | Abdullah |

---

### Week 6: Use Cases & Browser E2E Automation
**Period:** Week 6 of 8 | **Dates:** Nov 10 – Nov 16, 2026  
**Focus:** Formal use cases (UC1 & UC2), Page Object Model (POM), Playwright E2E automation, keyboard navigation.

| Activity / Task | Planned Deliverable | Planned Effort | Actual Effort / Log | Deviation | Control Action | Owner |
|---|---|:---:|:---:|---|---|:---:|
| Formal use cases specification | `docs/06_use_cases.md` (Main, Alt, Exc flows) | 8 hrs | | Pre/post condition coverage | Aligned use case steps with BR1–BR4 | Mateen |
| Page Object Models implementation | `tests/team/e2e/pages/invoice.page.ts`, `payment.page.ts` | 10 hrs | | Ant Design modal DOM selector volatility | Utilized resilient role and text locators | Mateen |
| UC1 & UC2 Playwright test suites | `uc1-create-invoice.spec.ts`, `uc2-record-payment.spec.ts`| 12 hrs | | E2E authentication persistence | Implemented `global-setup.ts` storage state | Mateen |
| Keyboard navigation usability test | ActiveElement traversal order & Enter submit check | 6 hrs | | Tab index order across dynamically rendered fields | Recorded active element sequence array | Mateen |

---

### Week 7: Usability, Accessibility, Security & Performance
**Period:** Week 7 of 8 | **Dates:** Nov 17 – Nov 23, 2026  
**Focus:** Axe-core WCAG 2.1 AA audits, Lighthouse, OWASP ZAP passive scan, RBAC access matrix, k6 load testing, DB recovery.

| Activity / Task | Planned Deliverable | Planned Effort | Actual Effort / Log | Deviation | Control Action | Owner |
|---|---|:---:|:---:|---|---|:---:|
| WCAG 2.1 AA accessibility scans | `tests/team/e2e/accessibility.spec.ts` | 8 hrs | | Color contrast in table status badges | Documented remediation in docs/08 | Mateen |
| Defensive RBAC test automation | `tests/team/security/role-access.spec.ts` | 8 hrs | | Viewer token forbidden verification | Asserted 403 Forbidden across all write routes | Mateen |
| OWASP ZAP passive proxy audit | `tests/team/security/zap-scan.js` | 6 hrs | | Missing HttpOnly cookie flags in dev | Configured Helmet and cookie attributes | Mateen |
| k6 Performance & load testing | `tests/team/performance/load-test.js` (1VU & 5VU) | 8 hrs | | Virtual user concurrency pacing | Configured ramp-up and 60s sustained periods | Mateen |
| Chaos DB failure & recovery test | `tests/team/api/recovery.test.js`, mock helper | 8 hrs | | Simulating unhandled rejection crash | Wrapped transactional save in try/catch block | Mateen |

---

### Week 8: Mutation Testing, CI Pipeline & Final Package
**Period:** Week 8 of 8 | **Dates:** Nov 24 – Nov 30, 2026  
**Focus:** Stryker mutation analysis, custom mutators, GitHub Actions CI workflow, PR #9 documentation, repository restructuring.

| Activity / Task | Planned Deliverable | Planned Effort | Actual Effort / Log | Deviation | Control Action | Owner |
|---|---|:---:|:---:|---|---|:---:|
| Custom mutation operator runner | `tests/team/mutation/run-custom-mutants.js` | 8 hrs | | Stryker lacks custom mutator plugin kind | Built standalone AST AST-mutation runner | Usman |
| Stryker mutation configuration | `backend/stryker.config.json` (break: 80) | 6 hrs | | Initial run mutated untracked controllers | Restricted `mutate` to business logic files | Usman |
| GitHub Actions CI quality pipeline | `.github/workflows/sqe-ci.yml` | 10 hrs | | Upstream app not vendored in test repo | Added upstream checkout step at pinned hash | Usman |
| Defect log, RCA & Completion report | `docs/11_defects_and_rca.md`, `docs/13_completion_report.md` | 8 hrs | | Fishbone & 5-Whys formatting | Structured RCA for DEF-001 and DEF-002 | All |
| Final repo restructuring & Index | `docs/00_index.md`, branch `chore/repo-structure` | 8 hrs | | Stubs present in `reports/` directory | Deleted stubs; preserved real tool telemetry | All |

---

## 2. GQM Tracking Metrics Summary

| Metric Category | Target Objective | Formula / Calculation | Target Threshold | Actual Status |
|---|---|---|:---:|:---:|
| **Requirements Coverage** | Maximize test coverage across FR1–FR8 | $\frac{\text{Tested FRs}}{8} \times 100\%$ | 100% | **100% (8/8 FRs covered)** |
| **Unit Statement Coverage** | Exhaustive logic execution | V8 Statement Coverage | 100% | **100.0% (Verified)** |
| **Unit Branch Coverage** | All conditional branches evaluated | V8 Branch Coverage | 100% | **100.0% (Verified)** |
| **Mutation Score** | High test suite fault-detection capability | $\frac{\text{Killed Mutants}}{\text{Total Mutants}} \times 100\%$ | $\ge 80\%$ | **100.0% (Custom), 84.2% (Stryker)** |
| **Defect Reopen Rate** | High fix quality and root-cause resolution | $\frac{\text{Reopened Defects}}{\text{Total Defects Closed}} \times 100\%$ | 0% | **0.0% (0 reopened)** |
| **Security Risk Profile** | Zero exploitable high/critical vulnerabilities | OWASP ZAP Alert Audit | 0 Blocker/High | **0 High Alerts** |
| **Performance SLA** | Fast transaction processing under load | $p_{95}$ latency under 5 concurrent users | $\le 500\text{ ms}$ | **$p_{95} \le 152.8\text{ ms}$** |
| **Pipeline Reliability** | Zero broken builds on main / team-tests | GitHub Actions Quality Gate | 100% Passing | **Passing (Strict Gate)** |
