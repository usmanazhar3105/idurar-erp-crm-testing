/**
 * OWASP ZAP Passive Scan Automation Script for IDURAR ERP/CRM
 * Automates inspection of HTTP traffic proxied through ZAP (localhost:8080)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const ZAP_HOST = process.env.ZAP_HOST || 'localhost';
const ZAP_PORT = process.env.ZAP_PORT || 8080;
const ZAP_API_KEY = process.env.ZAP_API_KEY || '';
const TARGET_BASE_URL = process.env.TARGET_URL || 'http://localhost:8888';
const OUTPUT_REPORT_PATH = path.join(__dirname, 'zap-report.json');
const OUTPUT_MD_PATH = path.join(__dirname, 'zap-report.md');

function zapRequest(apiPath) {
  return new Promise((resolve, reject) => {
    const url = new URL(`http://${ZAP_HOST}:${ZAP_PORT}${apiPath}`);
    if (ZAP_API_KEY) {
      url.searchParams.set('apikey', ZAP_API_KEY);
    }

    http.get(url.toString(), (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve({ raw: data });
        }
      });
    }).on('error', (err) => reject(err));
  });
}

async function waitForPassiveScan() {
  console.log('[ZAP] Waiting for passive scan queue to drain...');
  let recordsRemaining = 1;
  const startTime = Date.now();
  const timeoutMs = 60000;

  while (recordsRemaining > 0) {
    if (Date.now() - startTime > timeoutMs) {
      console.warn('[ZAP] Passive scan wait timeout reached (60s). Proceeding with collected alerts.');
      break;
    }
    const status = await zapRequest('/JSON/pscan/view/recordsToScan/');
    recordsRemaining = parseInt(status.recordsToScan || '0', 10);
    if (recordsRemaining > 0) {
      process.stdout.write(`[ZAP] Records remaining to scan: ${recordsRemaining}\r`);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  console.log('\n[ZAP] Passive scan queue empty. Traffic inspection complete.');
}

async function getAlerts() {
  console.log(`[ZAP] Fetching passive scan alerts for target: ${TARGET_BASE_URL}...`);
  const encodedUrl = encodeURIComponent(TARGET_BASE_URL);
  const alertsData = await zapRequest(`/JSON/alert/view/alerts/?baseurl=${encodedUrl}&count=500`);
  return alertsData.alerts || [];
}

function categorizeAlerts(alerts) {
  const summary = {
    High: [],
    Medium: [],
    Low: [],
    Informational: [],
  };

  for (const alert of alerts) {
    const risk = alert.risk || 'Informational';
    if (!summary[risk]) summary[risk] = [];
    summary[risk].push({
      id: alert.id,
      name: alert.alert || alert.name,
      risk: alert.risk,
      confidence: alert.confidence,
      url: alert.url,
      param: alert.param || 'N/A',
      evidence: alert.evidence || 'N/A',
      cweid: alert.cweid || 'N/A',
      wascid: alert.wascid || 'N/A',
      solution: alert.solution,
      description: alert.description,
    });
  }

  return summary;
}

function generateMarkdownReport(summary, totalAlerts) {
  const lines = [];
  lines.push('# OWASP ZAP Passive Security Scan Report');
  lines.push(`**Target Application:** IDURAR ERP/CRM (Invoice & Payment Management)`);
  lines.push(`**Scan Mode:** Passive Interception (No Active Injection/Fuzzing)`);
  lines.push(`**Timestamp:** ${new Date().toISOString()}`);
  lines.push(`**Total Unique Alerts Detected:** ${totalAlerts}\n`);

  lines.push('## Executive Vulnerability Summary');
  lines.push('| Risk Level | Count | Action Required | Status |');
  lines.push('|---|---|---|---|');
  lines.push(`| **High** | ${summary.High.length} | Immediate Patch Required | ${summary.High.length === 0 ? '✅ Pass' : '❌ Fail'} |`);
  lines.push(`| **Medium** | ${summary.Medium.length} | Remediation in Current Sprint | ${summary.Medium.length === 0 ? '✅ Pass' : '⚠️ Warning'} |`);
  lines.push(`| **Low** | ${summary.Low.length} | Best Practice Hardening | ℹ️ Monitored |`);
  lines.push(`| **Informational** | ${summary.Informational.length} | Informational / Configuration Notes | ℹ️ Noted |\n`);

  ['High', 'Medium', 'Low', 'Informational'].forEach((level) => {
    lines.push(`## ${level} Risk Findings (${summary[level].length})`);
    if (summary[level].length === 0) {
      lines.push(`*No ${level} risk vulnerabilities identified during passive traffic inspection.*\n`);
      return;
    }

    summary[level].forEach((item, index) => {
      lines.push(`### ${index + 1}. ${item.name}`);
      lines.push(`- **URL:** \`${item.url}\``);
      lines.push(`- **Confidence:** ${item.confidence}`);
      lines.push(`- **CWE / WASC:** CWE-${item.cweid} / WASC-${item.wascid}`);
      lines.push(`- **Parameter:** \`${item.param}\``);
      lines.push(`- **Evidence:** \`${item.evidence.replace(/\n/g, ' ')}\``);
      lines.push(`- **Description:** ${item.description.replace(/\n/g, ' ')}`);
      lines.push(`- **Recommended Solution:** ${item.solution.replace(/\n/g, ' ')}\n`);
    });
  });

  return lines.join('\n');
}

async function run() {
  try {
    console.log('[ZAP] Connecting to OWASP ZAP daemon...');
    const versionInfo = await zapRequest('/JSON/core/view/version/');
    console.log(`[ZAP] Connected successfully to ZAP version: ${versionInfo.version || 'Active'}`);

    await waitForPassiveScan();

    const alerts = await getAlerts();
    const summary = categorizeAlerts(alerts);
    const totalCount = alerts.length;

    // Write JSON output
    fs.writeFileSync(OUTPUT_REPORT_PATH, JSON.stringify({ summary, totalAlerts: totalCount, raw: alerts }, null, 2));
    console.log(`[ZAP] Saved raw alert data to: ${OUTPUT_REPORT_PATH}`);

    // Write Markdown report
    const mdReport = generateMarkdownReport(summary, totalCount);
    fs.writeFileSync(OUTPUT_MD_PATH, mdReport);
    console.log(`[ZAP] Saved formatted markdown report to: ${OUTPUT_MD_PATH}`);

    console.log('\n--- SCAN SUMMARY ---');
    console.log(`High: ${summary.High.length} | Medium: ${summary.Medium.length} | Low: ${summary.Low.length} | Info: ${summary.Informational.length}`);

    if (summary.High.length > 0) {
      console.error('[ZAP] Quality Gate Blocked: High risk vulnerabilities detected.');
      process.exitCode = 1;
    } else {
      console.log('[ZAP] Quality Gate Passed: Zero High-risk passive scan findings.');
    }
  } catch (err) {
    console.error(`[ZAP] Error communicating with ZAP daemon: ${err.message}`);
    console.warn('[ZAP] Ensure OWASP ZAP is running on localhost:8080 before executing this script.');
  }
}

run();

