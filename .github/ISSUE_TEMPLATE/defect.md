---
name: Defect Report
about: Create a formal defect issue for tracking in the SQE project
title: '[DEF-XXX]: '
labels: defect
assignees: ''
---

### Defect Metadata
- **Defect ID:** DEF-XXX
- **Severity:** Blocker / Critical / High / Medium / Low
- **Priority:** P1 (Immediate) / P2 (High) / P3 (Normal) / P4 (Low)
- **Status:** Open / In Progress / Fixed / Closed / Rejected
- **Triage Decision:** Fix Immediately / Defer / Won't Fix / As Designed
- **Linked Risk Register ID:** e.g. RSK-P-01 (Negative or zero boundary bypass)
- **Failing Test Case ID:** e.g. TC-U-34, EP-INV-02, BVA-PAY-01

### Description
<!-- A clear and concise description of the observed defect. -->

### Steps to Reproduce
1. In module / endpoint: ...
2. Input payload / action: ...
3. Execute operation: ...
4. Observe response / state: ...

### Expected Result
<!-- According to requirements (FR1-FR8) and business rules (BR1-BR4). -->

### Actual Result
<!-- What the application actually did or returned. -->

### Root Cause Analysis (5 Whys / Fishbone Category)
- **Why 1:** 
- **Why 2:** 
- **Why 3:** 
- **Why 4:** 
- **Why 5:** 
- **Category:** Code Logic / Data Validation / Specification Gap / Configuration

### Corrective & Preventive Action (CAPA)
- **Corrective Action (Fix Applied):** 
- **Preventive Action (Regression Guard):** 
- **Linked Pull Request:** 
