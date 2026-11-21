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
- **Download Link:** [SonarQube Community Build](https://www.sonarsource.com/products/sonarqube/downloads/)
- **Local Startup:**
  Extract zip to `C:\sonarqube` and run:
  ```cmd
  C:\sonarqube\bin\windows-x86-64\StartSonar.bat
  ```
- **SonarScanner CLI Installation:**
  Download SonarScanner CLI for Windows, add `bin` to Windows `PATH`.
- **Verification Command:**
  ```powershell
  sonar-scanner --version
  ```
  *Expected Output:* `SonarScanner 5.x.x` / `SonarQube server 10.x.x`

### 2.5 k6 (Performance & Load Testing)
- **Installation:** Download Windows `.msi` from [k6.io/docs/get-started/installation](https://k6.io/docs/get-started/installation/) or install via winget:
  ```powershell
  winget install k6 --source winget
  ```
- **Verification Command:**
  ```powershell
  k6 version
  ```
  *Expected Output:* `k6 v0.50.x (windows/amd64)`

### 2.6 OWASP ZAP (Dynamic Application Security Testing)
- **Installation:** Download Windows 64-bit installer from [zaproxy.org/download/](https://www.zaproxy.org/download/)
- **Default Path:** `C:\Program Files\ZAP\Zed Attack Proxy\zap.bat`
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
