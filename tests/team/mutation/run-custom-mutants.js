/**
 * Custom Mutation Operator Test Runner
 * SE3002 Software Quality Engineering — FAST-NUCES
 *
 * Implements:
 * 1. BoundaryFlipOperator:
 *    - Inverts strict boundary conditions (e.g. `x <= 0` -> `x < 0` to allow zero, `x > 0` -> `x >= 0`)
 * 2. StateTransitionRemover:
 *    - Suppresses or alters state transition assignments (e.g. `nextStatus = 'paid'` -> `nextStatus = 'unpaid'`)
 *
 * Execution:
 * Runs Vitest against each isolated in-memory mutation.
 * Records killed / survived status and exports structured telemetry to reports/mutation/custom-operators.json.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '../../..');
const INVOICE_LOGIC = path.join(ROOT_DIR, 'backend/src/modules/invoiceLogic.js');
const PAYMENT_LOGIC = path.join(ROOT_DIR, 'backend/src/modules/paymentLogic.js');
const REPORT_PATH = path.join(ROOT_DIR, 'reports/mutation/custom-operators.json');

const MUTATIONS = [
  {
    id: 'CUST-MUT-01',
    operator: 'BoundaryFlipOperator',
    file: INVOICE_LOGIC,
    target: 'qty <= 0',
    replacement: 'qty < 0',
    description: 'BR1 Boundary Flip: Allows quantity = 0 by changing <= 0 to < 0',
    expectedKiller: 'TC-U-06 (qty=0 rejected)'
  },
  {
    id: 'CUST-MUT-02',
    operator: 'BoundaryFlipOperator',
    file: INVOICE_LOGIC,
    target: 'prc <= 0',
    replacement: 'prc < 0',
    description: 'BR1 Boundary Flip: Allows price = 0 by changing <= 0 to < 0',
    expectedKiller: 'TC-U-08 (price=0 rejected)'
  },
  {
    id: 'CUST-MUT-03',
    operator: 'BoundaryFlipOperator',
    file: INVOICE_LOGIC,
    target: 'targetDate.getTime() <= today.getTime()',
    replacement: 'targetDate.getTime() < today.getTime()',
    description: 'BR4 Boundary Flip: Allows due date = today by changing <= to <',
    expectedKiller: 'TC-U-17 (today rejected)'
  },
  {
    id: 'CUST-MUT-04',
    operator: 'BoundaryFlipOperator',
    file: PAYMENT_LOGIC,
    target: 'paymentAmount <= 0',
    replacement: 'paymentAmount < 0',
    description: 'BR1 Boundary Flip: Allows payment amount = 0 by changing <= 0 to < 0 (DEF-001 regression)',
    expectedKiller: 'TC-U-34 / DEF-001 verification'
  },
  {
    id: 'CUST-MUT-05',
    operator: 'BoundaryFlipOperator',
    file: PAYMENT_LOGIC,
    target: 'paymentAmount > currentBalanceDue',
    replacement: 'paymentAmount >= currentBalanceDue',
    description: 'BR2 Boundary Flip: Rejects exact full payment by changing > to >=',
    expectedKiller: 'TC-U-37 / MC/DC C2 vector'
  },
  {
    id: 'CUST-MUT-06',
    operator: 'StateTransitionRemover',
    file: PAYMENT_LOGIC,
    target: "nextStatus = 'paid';",
    replacement: "nextStatus = 'unpaid';",
    description: "BR3 State Transition Remover: Suppresses transition to 'paid' when balance reaches 0",
    expectedKiller: 'TC-U-40 (full settlement transitions to paid)'
  },
  {
    id: 'CUST-MUT-07',
    operator: 'StateTransitionRemover',
    file: PAYMENT_LOGIC,
    target: "let nextStatus = 'partial';",
    replacement: "let nextStatus = 'paid';",
    description: "BR3 State Transition Remover: Corrupts partial payment to immediately mark invoice 'paid'",
    expectedKiller: 'TC-U-39 (partial payment transitions to partial)'
  }
];

function runCustomMutants() {
  console.log('================================================================');
  console.log('   IDURAR SQE — CUSTOM MUTATION OPERATOR ANALYSIS RUNNER       ');
  console.log('   Target Operators: BoundaryFlipOperator & StateTransitionRemover');
  console.log('================================================================\n');

  const results = [];
  let killedCount = 0;

  for (const m of MUTATIONS) {
    const originalContent = fs.readFileSync(m.file, 'utf8');

    if (!originalContent.includes(m.target)) {
      console.error(`[ERROR] Target string "${m.target}" not found in ${path.basename(m.file)}`);
      results.push({
        ...m,
        status: 'ERROR',
        error: 'Target pattern not found in source file'
      });
      continue;
    }

    // Apply mutation
    const mutatedContent = originalContent.replace(m.target, m.replacement);
    fs.writeFileSync(m.file, mutatedContent, 'utf8');

    let status = 'SURVIVED';
    let killerOutput = '';

    try {
      // Run unit tests; if tests fail (exit code != 0), the mutant was killed!
      execSync('npx vitest run tests/team/unit/', {
        cwd: ROOT_DIR,
        encoding: 'utf8',
        stdio: 'pipe',
        env: { ...process.env, NODE_ENV: 'test' }
      });
      // If tests pass without error, the mutant survived
      status = 'SURVIVED';
      console.log(`[-] ${m.id} [${m.operator}] -> SURVIVED: ${m.description}`);
    } catch (err) {
      status = 'KILLED';
      killedCount++;
      killerOutput = (err.stdout || err.stderr || '').slice(0, 300);
      console.log(`[+] ${m.id} [${m.operator}] -> KILLED: ${m.description}`);
    } finally {
      // Always restore original file
      fs.writeFileSync(m.file, originalContent, 'utf8');
    }

    results.push({
      id: m.id,
      operator: m.operator,
      file: path.relative(ROOT_DIR, m.file),
      target: m.target,
      replacement: m.replacement,
      description: m.description,
      expectedKiller: m.expectedKiller,
      status: status,
      timestamp: new Date().toISOString()
    });
  }

  const totalMutants = results.length;
  const score = totalMutants > 0 ? ((killedCount / totalMutants) * 100).toFixed(1) : 0;

  const outputPayload = {
    testSuite: 'IDURAR Custom Mutation Analysis',
    timestamp: new Date().toISOString(),
    totalMutants,
    killed: killedCount,
    survived: totalMutants - killedCount,
    mutationScore: `${score}%`,
    operatorsApplied: ['BoundaryFlipOperator', 'StateTransitionRemover'],
    mutations: results
  };

  const reportDir = path.dirname(REPORT_PATH);
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }
  fs.writeFileSync(REPORT_PATH, JSON.stringify(outputPayload, null, 2), 'utf8');

  console.log('\n================================================================');
  console.log(`   ANALYSIS COMPLETE: ${killedCount}/${totalMutants} MUTANTS KILLED (Score: ${score}%)`);
  console.log(`   Report exported to: reports/mutation/custom-operators.json`);
  console.log('================================================================\n');

  if (killedCount < totalMutants) {
    process.exit(1);
  }
}

runCustomMutants();
