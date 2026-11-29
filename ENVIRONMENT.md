# ENVIRONMENT AND TOOL CHAIN SPECIFICATION
**Course:** SE3002 Software Quality Engineering — FAST-NUCES (Fall 2026)  
**Target Application:** IDURAR ERP/CRM (v2.1.0)  
**Target Module:** Invoice and Payment Management  
**Operating System:** Windows 10/11 64-bit (Native / Non-Docker Execution)  
**Git Branch:** `chore/repo-structure` (Tracking `team-tests`)  

---

## 1. Verified Runtime and Core Tool Versions

All tool versions below have been verified via direct `--version` execution or read from `package.json` / `package-lock.json`:

| Tool / Runtime | Verified Version | Verification Method | Role in Project Pipeline |
|---|---|---|---|
| **Node.js** | `v24.19.0` (Active) / `v18 LTS` (`.nvmrc`) | `node --version` | JavaScript test execution runtime & automation engines |
| **npm** | `11.17.0` | `npm --version` | Package manager for root and backend dependency trees |
| **Git** | `2.55.0.windows.3` | `git --version` | Distributed revision control & branch management |
| **Vitest** | `1.6.0` (Lockfile: `1.6.1`) | `package.json` / `npx vitest --version` | Unit test execution runner & MC/DC test engine |
| **@vitest/coverage-v8** | `1.6.0` (Lockfile: `1.6.1`) | `package.json` / lockfile | V8 code coverage provider (100% threshold enforcement) |
| **Playwright Test** | `1.65.1` | `package.json` / lockfile | E2E browser automation, API integration & WCAG test driver |
| **@axe-core/playwright** | `4.14.0` | `package.json` / lockfile | Automated WCAG 2.1 AA accessibility vulnerability scanner |
| **js-yaml** | `5.5.0` | `package.json` / lockfile | OpenAPI 3.0.3 specification parser for test generator |
| **k6 OSS** | `v2.2.0` (windows/amd64) | `k6 version` | Performance load testing engine (1 VU & 5 VU scenarios) |
| **SonarQube Scanner** | `10.x` Community / CLI | `sonar-project.properties` | Static analysis, cyclomatic complexity & code smell gate |
| **MongoDB Atlas** | `v7.0.x` Cloud M0 | Connection URI test | Cloud persistent database for application storage |

---

## 2. Upstream Application Pinning
- **Upstream Repository URL:** `https://github.com/idurar/idurar-erp-crm.git`
- **Upstream Licence:** `AGPL-3.0`
- **Verified Commit Hash:** `1ce89d3a25d294ee1a8ad3a769b0ff6e490d39d5`
- **Upstream Release Tag:** `v2.1.0` (Merge pull request #340 from idurar/issues/core-less-issue)
- **Local Upstream Path:** `./upstream/` (gitignored, cloned on-demand via `scripts/setup-upstream.ps1`)

---

## 3. Environment Variable Configuration
Secrets and database connection strings are never committed to revision control. 
Template configurations are provided in `backend/.variables.env.example`:

```env
PORT=8888
DATABASE=mongodb+srv://<USER>:<PASSWORD>@<CLUSTER>.mongodb.net/idurar-erp-crm?retryWrites=true&w=majority
JWT_SECRET=<YOUR_JWT_SECRET_KEY>
KEY=<YOUR_SESSION_COOKIE_SECRET>
NODE_ENV=development
```
