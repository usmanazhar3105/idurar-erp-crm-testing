# IDURAR ERP/CRM Test Engineering Workspace
**Course:** SE3002 Software Quality Engineering — Final Project  
**Institution:** FAST National University of Computer and Emerging Sciences (FAST-NUCES)  
**Target Module:** Invoice and Payment Management  

## Folder Structure

```text
tests/team/
├── unit/           # Unit tests (Vitest) focusing on isolated business logic and calculation routines
├── api/            # API integration tests (Playwright test runner / Supertest) verifying REST endpoints
├── e2e/            # End-to-End browser UI automation (Playwright) covering user journeys
├── data/           # Database seeding, fixtures, clean state baselines, and reset utilities
├── performance/    # Load, stress, and spike test scripts (k6)
├── security/       # Automated DAST scanning configurations and passive proxy hooks (OWASP ZAP)
└── mutation/       # Fault injection and mutation testing configurations (Stryker)
```

## Test Execution Guidelines
- Run unit tests: `npm run test:unit`
- Run API tests: `npm run test:api`
- Run E2E tests: `npm run test:e2e`
- Run Stryker mutation: `npx stryker run`
- Run k6 performance: `k6 run tests/team/performance/invoice_payment_load.js`
