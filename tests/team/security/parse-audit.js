/**
 * Dependency Security Audit Parser for IDURAR ERP/CRM
 * Executes `npm audit --json` or parses exported audit JSON,
 * groups vulnerabilities by severity, checks module impact,
 * and formats findings into Markdown and JSON.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const REPORT_MD_PATH = path.join(__dirname, 'dependency-audit-report.md');

function runAudit() {
  console.log('[AUDIT] Running npm audit --json across project dependencies...');
  try {
    const raw = execSync('npm audit --json', { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    return JSON.parse(raw);
  } catch (err) {
    // npm audit returns exit code 1 if vulnerabilities are found
    if (err.stdout) {
      try {
        return JSON.parse(err.stdout);
      } catch (e) {
        console.error('[AUDIT] Failed to parse npm audit stdout JSON');
        throw err;
      }
    }
    throw err;
  }
}

function analyzeAudit(auditData) {
  const vulnerabilities = auditData.vulnerabilities || {};
  const metadata = auditData.metadata?.vulnerabilities || {
    info: 0,
    low: 0,
    moderate: 0,
    high: 0,
    critical: 0,
    total: 0,
  };

  const findings = [];

  for (const [pkgName, pkgInfo] of Object.entries(vulnerabilities)) {
    const via = Array.isArray(pkgInfo.via) ? pkgInfo.via : [];
    const directAdvisories = via.filter((v) => typeof v === 'object');

    if (directAdvisories.length > 0) {
      for (const adv of directAdvisories) {
        findings.push({
          package: pkgName,
          severity: adv.severity || pkgInfo.severity,
          title: adv.title || 'Security Advisory',
          url: adv.url || `https://github.com/advisories`,
          range: adv.range || pkgInfo.range,
          fixAvailable: pkgInfo.fixAvailable ? JSON.stringify(pkgInfo.fixAvailable) : 'Manual update required',
          isDirect: pkgInfo.isDirect || false,
          effects: pkgInfo.effects || [],
          impactsCore: ['express', 'mongoose', 'jsonwebtoken', 'bcrypt', 'cors'].some((c) =>
            pkgName.includes(c) || (pkgInfo.effects && pkgInfo.effects.includes(c))
          ),
        });
      }
    } else {
      findings.push({
        package: pkgName,
        severity: pkgInfo.severity,
        title: `Transitive dependency issue via ${via.join(', ')}`,
        url: 'N/A',
        range: pkgInfo.range,
        fixAvailable: pkgInfo.fixAvailable ? JSON.stringify(pkgInfo.fixAvailable) : 'None',
        isDirect: pkgInfo.isDirect || false,
        effects: pkgInfo.effects || [],
        impactsCore: false,
      });
    }
  }

  return { metadata, findings };
}

function generateMarkdown({ metadata, findings }) {
  const lines = [];
  lines.push('# Third-Party Dependency Security Audit Report');
  lines.push(`**Application:** IDURAR ERP/CRM (v2.1.0)`);
  lines.push(`**Audit Tool:** \`npm audit\` (Node.js & npm Security Advisory Database)`);
  lines.push(`**Generated At:** ${new Date().toISOString()}\n`);

  lines.push('## 1. Vulnerability Summary by Severity');
  lines.push('| Severity | Count | Production Risk Status | SLA Resolution Target |');
  lines.push('|---|---|---|---|');
  lines.push(`| **Critical** | ${metadata.critical} | ${metadata.critical > 0 ? '🔴 High Risk - Block Release' : '🟢 Zero Critical'} | Immediate (< 24h) |`);
  lines.push(`| **High** | ${metadata.high} | ${metadata.high > 0 ? '🟠 Elevated Risk' : '🟢 Zero High'} | Current Sprint (< 7d) |`);
  lines.push(`| **Moderate** | ${metadata.moderate} | 🟡 Monitored / Triage | Next Release (< 30d) |`);
  lines.push(`| **Low** | ${metadata.low} | ⚪ Low Risk / Dev Tool | Scheduled Maintenance |`);
  lines.push(`| **Total** | ${metadata.total} | ${metadata.total === 0 ? '✅ Clean' : '⚠️ Action Required'} | - |\n`);

  lines.push('## 2. Detailed Findings and Triage Table');
  if (findings.length === 0) {
    lines.push('*No third-party dependency vulnerabilities were reported by npm audit.*\n');
  } else {
    lines.push('| Package | Severity | Title / CVE | Affected Range | Fix / Upgrade Path | Core Module Impact |');
    lines.push('|---|---|---|---|---|---|');
    for (const item of findings) {
      const coreBadge = item.impactsCore ? '⚠️ Yes (Core Backend)' : 'No (Transitive/Tooling)';
      lines.push(`| \`${item.package}\` | **${item.severity.toUpperCase()}** | [${item.title}](${item.url}) | \`${item.range}\` | \`${item.fixAvailable}\` | ${coreBadge} |`);
    }
    lines.push('');
  }

  lines.push('## 3. Dependency Triage Protocol');
  lines.push('1. **Direct Backend Dependencies:** Any vulnerability in packages handling authentication (`jsonwebtoken`, `bcryptjs`), database connectivity (`mongoose`, `mongodb`), or HTTP routing (`express`, `cors`) must be upgraded immediately.');
  lines.push('2. **Frontend Build Tooling:** Vulnerabilities confined to Vite/Webpack dev-servers, bundling plugins, or Babel do not expose production runtime attack vectors if not bundled into the client bundle.');
  lines.push('3. **Automated Remediation Command:**');
  lines.push('   ```bash');
  lines.push('   npm audit fix');
  lines.push('   # Or for breaking changes with thorough regression validation:');
  lines.push('   npm audit fix --force');
  lines.push('   ```');

  return lines.join('\n');
}

try {
  const auditData = runAudit();
  const analyzed = analyzeAudit(auditData);
  const mdReport = generateMarkdown(analyzed);

  fs.writeFileSync(REPORT_MD_PATH, mdReport);
  console.log(`[AUDIT] Successfully generated dependency audit report at: ${REPORT_MD_PATH}`);
  console.log(`[AUDIT] Critical: ${analyzed.metadata.critical}, High: ${analyzed.metadata.high}, Moderate: ${analyzed.metadata.moderate}, Low: ${analyzed.metadata.low}`);
} catch (e) {
  console.error(`[AUDIT] Error running dependency audit: ${e.message}`);
}

