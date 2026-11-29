/**
 * OpenAPI Specification Constraint Change Demonstration
 * SE3002 Software Quality Engineering — FAST-NUCES (Area 2: Abdullah)
 *
 * Demonstrates automated test vector regeneration when schema constraints are altered:
 * - Constraint Change 1: Sets `minItems: 2` on `InvoiceCreateRequest.items` (rejects 1-item invoices)
 * - Constraint Change 2: Adds `maximum: 10000.00` on `PaymentCreateRequest.amount` (adds 3-point BVA around upper limit)
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const { generateTestCases } = require('./generator');

const SPEC_PATH = path.join(__dirname, 'openapi.yaml');

function runDemo() {
  console.log('================================================================');
  console.log('  OPENAPI SPECIFICATION CONSTRAINT CHANGE & REGENERATION DEMO  ');
  console.log('  Course: SE3002 Software Quality Engineering — FAST-NUCES      ');
  console.log('================================================================\n');

  // 1. BASELINE SPEC GENERATION
  const baseSpec = yaml.load(fs.readFileSync(SPEC_PATH, 'utf8'));
  const beforeInvoiceCases = generateTestCases('InvoiceCreateRequest', baseSpec);
  const beforePaymentCases = generateTestCases('PaymentCreateRequest', baseSpec);
  const totalBefore = beforeInvoiceCases.length + beforePaymentCases.length;

  console.log('[BASELINE SPECIFICATION]');
  console.log(`- Invoice Items minItems: ${baseSpec.components.schemas.InvoiceCreateRequest.properties.items.minItems || 1}`);
  console.log(`- Payment Amount maximum: ${baseSpec.components.schemas.PaymentCreateRequest.properties.amount.maximum || 'None (Unbounded)'}`);
  console.log(`  -> Baseline Invoice Vectors: ${beforeInvoiceCases.length} (EP: ${beforeInvoiceCases.filter(c => c.type === 'EP').length}, BVA: ${beforeInvoiceCases.filter(c => c.type === 'BVA').length})`);
  console.log(`  -> Baseline Payment Vectors: ${beforePaymentCases.length} (EP: ${beforePaymentCases.filter(c => c.type === 'EP').length}, BVA: ${beforePaymentCases.filter(c => c.type === 'BVA').length})`);
  console.log(`  -> TOTAL BASELINE TEST CASES: ${totalBefore}\n`);

  // 2. APPLY TWO CONSTRAINT MUTATIONS IN MEMORY
  console.log('----------------------------------------------------------------');
  console.log('APPLYING TWO CONTRACT SPECIFICATION CONSTRAINTS:');
  console.log('  [+] Constraint 1: Set InvoiceCreateRequest.items.minItems = 2');
  console.log('  [+] Constraint 2: Set PaymentCreateRequest.amount.maximum = 10000.00');
  console.log('----------------------------------------------------------------\n');

  const modifiedSpec = JSON.parse(JSON.stringify(baseSpec));
  modifiedSpec.components.schemas.InvoiceCreateRequest.properties.items.minItems = 2;
  modifiedSpec.components.schemas.PaymentCreateRequest.properties.amount.maximum = 10000.00;

  // 3. REGENERATE TEST VECTORS
  const afterInvoiceCases = generateTestCases('InvoiceCreateRequest', modifiedSpec);
  const afterPaymentCases = generateTestCases('PaymentCreateRequest', modifiedSpec);
  const totalAfter = afterInvoiceCases.length + afterPaymentCases.length;

  console.log('[REGENERATED SPECIFICATION OUTCOMES]');
  console.log(`  -> Updated Invoice Vectors:  ${afterInvoiceCases.length} (EP: ${afterInvoiceCases.filter(c => c.type === 'EP').length}, BVA: ${afterInvoiceCases.filter(c => c.type === 'BVA').length})`);
  console.log(`  -> Updated Payment Vectors:  ${afterPaymentCases.length} (EP: ${afterPaymentCases.filter(c => c.type === 'EP').length}, BVA: ${afterPaymentCases.filter(c => c.type === 'BVA').length})`);
  console.log(`  -> TOTAL REGENERATED TEST CASES: ${totalAfter}`);
  console.log(`  -> NET INCREASE: +${totalAfter - totalBefore} automated test cases\n`);

  console.log('================================================================');
  console.log('NEWLY DERIVED TEST VECTORS FROM SPECIFICATION CHANGES:');
  console.log('================================================================');
  const newInvoice = afterInvoiceCases.filter(a => !beforeInvoiceCases.some(b => b.id === a.id));
  const newPayment = afterPaymentCases.filter(a => !beforePaymentCases.some(b => b.id === a.id));

  for (const tc of [...newInvoice, ...newPayment]) {
    console.log(`  [+] ${tc.id} [${tc.type}] [${tc.schema}]`);
    console.log(`      Description: ${tc.description}`);
    console.log(`      Expected Status: ${tc.expectedStatus} | Outcome: ${tc.expectedOutcome}`);
  }

  console.log('================================================================\n');
}

runDemo();
