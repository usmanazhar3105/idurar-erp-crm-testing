# Test Execution & Verification Reports Directory

This directory contains **only real, tool-generated test output and audit artifacts**. In accordance with strict academic integrity rules, no hand-written or placeholder report stubs are permitted.

Below is the mapping of report subdirectories to the exact terminal commands required to generate each artifact.

---

## 1. Unit Test Coverage (`reports/coverage/`)
- **Tool:** Vitest v1.6.0 with `@vitest/coverage-v8`
- **Generates:** `index.html`, `lcov.info`, `coverage-final.json`
- **Execution Command:**
  ```powershell
  npm run test:unit:coverage
  ```

---

## 2. Mutation Analysis (`reports/mutation/`)
- **Tool:** StrykerJS Mutator & Custom AST Mutator Runner (`tests/team/mutation/run-custom-mutants.js`)
- **Generates:** `mutation-report.html`, `mutation-report.json`, `custom-operators.json`
- **Execution Commands:**
  ```powershell
  # Standard Stryker Mutation Run:
  npm run test:mutation

  # Custom Mutation Operators (BoundaryFlip & StateTransitionRemover):
  npm run test:mutation:custom
  ```

---

## 3. End-to-End Playwright Execution (`reports/playwright/`)
- **Tool:** Playwright Test v1.65+
- **Generates:** HTML test report, traces, and execution summaries
- **Execution Command:**
  ```powershell
  npm run test:e2e
  ```

---

## 4. Usability & Accessibility Audits (`reports/lighthouse/` & `reports/axe/`)
- **Tools:** Google Lighthouse CLI & `@axe-core/playwright`
- **Generates:**
  - `reports/lighthouse/before/` & `reports/lighthouse/after/`: HTML performance, accessibility, SEO, best practices audits.
  - `reports/axe/before/` & `reports/axe/after/`: JSON WCAG 2.1 AA violation logs.
- **Execution Commands:**
  ```powershell
  # Automated axe-core WCAG 2.1 scan:
  npm run test:accessibility

  # Lighthouse baseline audit:
  npx lighthouse http://localhost:3000 --output html --output-path reports/lighthouse/before/lighthouse-baseline.html
  ```

---

## 5. Static Code Analysis (`reports/sonarqube/`)
- **Tool:** SonarQube Scanner CLI (Community Edition v10.x / Cloud)
- **Generates:** Exported quality gate metrics JSON, SonarQube dashboard screenshots
- **Execution Command:**
  ```powershell
  sonar-scanner -Dproject.settings=sonar-project.properties
  ```

---

## 6. Defensive Security Assessment (`reports/security/`)
- **Tools:** OWASP ZAP (Passive Scanner) & `npm audit`
- **Generates:** `zap-report.json`, `npm-audit.json`
- **Execution Commands:**
  ```powershell
  # npm dependency vulnerability audit:
  npm run audit

  # OWASP ZAP passive proxy scan:
  node tests/team/security/zap-scan.js
  ```

---

## 7. Performance & Resiliency Testing (`reports/performance/`)
- **Tools:** Grafana k6 OSS v0.50+ & Vitest Recovery Runner
- **Generates:** `k6-summary-1vu.json`, `k6-summary-5vu.json`, `env.txt`
- **Execution Commands:**
  ```powershell
  # 1 VU Baseline Load Scenario:
  k6 run --vus 1 --duration 60s --summary-export=reports/performance/k6-summary-1vu.json tests/team/performance/load-test.js

  # 5 VU Multi-User Stress Scenario:
  k6 run --vus 5 --duration 60s --summary-export=reports/performance/k6-summary-5vu.json tests/team/performance/load-test.js
  ```
