# Formal Generative AI Interaction & Integrity Record
**Course:** SE3002 Software Quality Engineering — FAST-NUCES (Fall 2026)  
**Target Application:** IDURAR ERP/CRM (v2.1.0)  
**Target Module:** Invoice and Payment Processing  
**Test Suite Branch:** `team-tests`  
**Document Version:** 1.0.0 (Final Deliverable)  

---

## 1. Academic Integrity & Responsible AI Declaration

> *"In strict adherence to the FAST-NUCES Academic Integrity Policy for SE3002, all generative artificial intelligence interactions throughout this quality engineering project were conducted responsibly, critically evaluated, and fully disclosed. All test scripts, assertion vectors, architectural models, and configuration files were reviewed, verified, and executed locally on native Windows and on GitHub Actions CI. No test outputs, scores, logs, or coverage numbers were invented or hand-edited. Every team member can explain, defend, and demonstrate every component, test case, assertion, and analysis in this submission. Complete prompt transcripts have been retained in `docs/prompts/` and remain available for inspection during the course viva."*

**Signed by the Project Team:**  
- Usman Azhar (`24I-3105`) — Area 1 Lead  
- Muhammad Abdullah (`24I-3141`) — Area 2 Lead  
- Abdul Mateen Baig (`24I-3019`) — Area 3 Lead  

---

## 2. Formal AI Interaction Register

| Prompt # | Tool Utilized | Engineering Purpose | Detailed Prompt Summary | Output Ingested into Project | Team Review, Validation & Modifications |
|:---:|---|---|---|---|---|
| **1** | Antigravity | Environment baseline & scope definition | Establish native Windows non-Docker environment, MongoDB Atlas setup, and baseline repository structure. | `docs/01_setup_and_scope.md`, `ENVIRONMENT.md`, `TEST_BASIS.md` | Verified native Windows PowerShell commands; tested MongoDB Atlas connection strings; confirmed branch `team-tests` initialization; sanitized secrets to `<USER>`, `<PASSWORD>`, `<CLUSTER>`. |
| **2** | Antigravity | Quality planning & risk register | Formulate test strategy, GQM framework, risk register, and formal Exit Criteria. | `docs/02_test_plan_and_risk_register.md`, `TEST_BASIS.md` | Tailored risk probabilities to IDURAR architecture; calibrated Exit Criteria thresholds (e.g., 80% mutation target, 100% unit coverage). |
| **3** | Antigravity | Static analysis & white-box design | Generate Control Flow Graphs (CFG), compute Cyclomatic Complexity, and evaluate MC/DC pairs. | `docs/03_static_analysis.md`, `sonar-project.properties` | Audited generated CFG paths against source files; manually verified boolean truth tables for Rule BR2 decision coverage. |
| **4** | Antigravity | Unit testing & coverage | Implement Vitest unit tests covering FR1–FR8 and business rules with v8 coverage. | `backend/vitest.config.ts`, `invoiceLogic.js`, `paymentLogic.js`, `tests/team/unit/*.test.js` | Executed Vitest locally; verified 100.0% statement, branch, function, and line coverage; added boundary tests for numeric-string, NaN, and BR2 C2 limit. |
| **5** | Antigravity | API testing & data generator | Author OpenAPI 3.0.3 specification, synthetic test data generator, and API test suite. | `tests/team/data/openapi.yaml`, `generator.js`, `invoice-api.test.js`, `docs/05_openapi_and_generator.md` | Validated OpenAPI syntax; executed generator script; verified EP and 3-point BVA (-0.01, 0, +0.01) test vectors against live Express API. |
| **6** | Antigravity | E2E automation & accessibility | Create Playwright Page Object Model tests for UC1/UC2 and axe-core accessibility audits. | `playwright.config.ts`, `pages/*.ts`, `uc1-create-invoice.spec.ts`, `uc2-record-payment.spec.ts`, `accessibility.spec.ts` | Ran Playwright tests in Chromium; tightened keyboard navigation activeElement order assertion; made axe scans fail on all WCAG violations. |
| **7** | Antigravity | Mutation testing & CI pipeline | Configure Stryker with custom AST mutators and author GitHub Actions CI workflow. | `stryker.config.json`, `BoundaryFlipOperator.js`, `run-custom-mutants.js`, `.github/workflows/sqe-ci.yml` | Built custom mutant runner; verified 7/7 custom mutants killed (100% score); confirmed CI pipeline blocks pull requests on coverage drops. |
| **8** | Antigravity | Security, load & resiliency testing | Automate RBAC tests, OWASP ZAP passive script, npm audit parser, k6 load test, and MongoDB failure mock. | `role-access.spec.ts`, `zap-scan.js`, `load-test.js`, `mongodb-failure.mock.js`, `recovery.test.js`, `docs/09_security.md`, `docs/10_performance_and_recovery.md` | Executed ZAP script against local proxy; verified k6 load run against cloud database; tested Mongoose drop mock recovery in Vitest (3/3 passed). |
| **9** | Antigravity | Defect logging, RCA & completion | Generate 8 GitHub defect issues, 5 Whys, fishbones, Pareto chart, weekly reports, GQM dashboard, and completion report. | `docs/11_defects_and_rca.md`, `docs/12_weekly_reports.md`, `docs/13_completion_report.md` | Audited all defect descriptions against actual test execution logs; verified Pareto math; confirmed final exit criteria alignment. |

---

## 3. Retained Prompt Transcripts
All prompt text transcripts matching Prompts 1 through 9 are retained as plain text records in [`docs/prompts/`](file:///c:/Users/matee/Downloads/SQE%20Project/idurar-erp-crm-testing/docs/prompts/) for inspection during viva examination.
