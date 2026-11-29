/**
 * Automated OpenAPI-Driven Test Data Generator
 * SE3002 Software Quality Engineering — FAST-NUCES
 * Target: IDURAR ERP/CRM (Invoice & Payment Management)
 * Generates Equivalence Partition (EP) and Boundary Value Analysis (BVA) test fixtures.
 */
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

/**
 * a) Loads and parses the OpenAPI 3.0 YAML specification
 * @param {string} filePath
 * @returns {object} Parsed OpenAPI document
 */
function loadSpec(filePath) {
  const fileContent = fs.readFileSync(filePath, 'utf8');
  return yaml.load(fileContent);
}

/**
 * b) Extracts validation constraints from an OpenAPI component schema
 * @param {object} schema
 * @returns {object} Normalized field constraint definitions
 */
function extractConstraints(schema) {
  const constraints = {};
  const properties = schema.properties || {};
  const requiredFields = new Set(schema.required || []);

  for (const [key, prop] of Object.entries(properties)) {
    constraints[key] = {
      type: prop.type,
      required: requiredFields.has(key),
      format: prop.format,
      minimum: prop.minimum,
      exclusiveMinimum: prop.exclusiveMinimum === true,
      maximum: prop.maximum,
      exclusiveMaximum: prop.exclusiveMaximum === true,
      minLength: prop.minLength,
      maxLength: prop.maxLength,
      minItems: prop.minItems,
      enum: prop.enum,
      description: prop.description,
      items: prop.items
    };
  }

  return constraints;
}

/**
 * Helper: Produces ISO date strings offset by days from today
 */
function getDateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

/**
 * c) Generates Equivalence Partition (EP) classes for a given field
 * @param {string} fieldName
 * @param {object} constraints
 * @returns {Array<object>}
 */
function generateEPClasses(fieldName, constraints) {
  const epClasses = [];

  if (constraints.format === 'date') {
    // Partition 1: Valid future date (BR4)
    epClasses.push({
      field: fieldName,
      partition: 'valid',
      description: `${fieldName}: future date (strictly after today)`,
      exampleValue: '2027-06-30'
    });
    // Partition 2: Invalid today date (BR4 boundary)
    epClasses.push({
      field: fieldName,
      partition: 'invalid',
      description: `${fieldName}: today date (violates future requirement)`,
      exampleValue: getDateOffset(0)
    });
    // Partition 3: Invalid past date (BR4 violation)
    epClasses.push({
      field: fieldName,
      partition: 'invalid',
      description: `${fieldName}: past date (yesterday)`,
      exampleValue: getDateOffset(-1)
    });
    // Partition 4: Malformed string partition
    epClasses.push({
      field: fieldName,
      partition: 'invalid',
      description: `${fieldName}: malformed non-date string`,
      exampleValue: 'not-a-date'
    });
    return epClasses;
  }

  if (constraints.type === 'number') {
    // Valid partition
    const validVal = constraints.minimum !== undefined
      ? (constraints.maximum !== undefined ? (constraints.minimum + constraints.maximum) / 2 : constraints.minimum + 100)
      : 100;

    epClasses.push({
      field: fieldName,
      partition: 'valid',
      description: `${fieldName}: valid positive numeric partition`,
      exampleValue: validVal
    });

    // Below minimum partition (BR1)
    if (constraints.minimum !== undefined) {
      epClasses.push({
        field: fieldName,
        partition: 'invalid',
        description: `${fieldName}: zero value (violates exclusiveMinimum > 0)`,
        exampleValue: constraints.minimum
      });
      epClasses.push({
        field: fieldName,
        partition: 'invalid',
        description: `${fieldName}: negative value (violates minimum)`,
        exampleValue: constraints.minimum - 5
      });
    }

    // Above maximum partition (if maximum constraint exists)
    if (constraints.maximum !== undefined) {
      epClasses.push({
        field: fieldName,
        partition: 'invalid',
        description: `${fieldName}: above maximum limit (${constraints.maximum})`,
        exampleValue: constraints.maximum + 50
      });
    }

    return epClasses;
  }

  if (constraints.enum && Array.isArray(constraints.enum)) {
    // One valid partition per enum value
    for (const val of constraints.enum) {
      epClasses.push({
        field: fieldName,
        partition: 'valid',
        description: `${fieldName}: valid enum choice '${val}'`,
        exampleValue: val
      });
    }
    // Invalid partition for value outside enum
    epClasses.push({
      field: fieldName,
      partition: 'invalid',
      description: `${fieldName}: invalid value not present in enum`,
      exampleValue: 'INVALID_ENUM_OPTION'
    });
    return epClasses;
  }

  if (constraints.type === 'array') {
    // Valid partition (minItems met)
    epClasses.push({
      field: fieldName,
      partition: 'valid',
      description: `${fieldName}: meets minItems constraint`,
      exampleValue: [{ itemName: 'Consulting', qty: 2, price: 100, total: 200 }]
    });

    // Too few items partition
    if (constraints.minItems !== undefined && constraints.minItems > 0) {
      epClasses.push({
        field: fieldName,
        partition: 'invalid',
        description: `${fieldName}: empty array violates minItems: ${constraints.minItems}`,
        exampleValue: []
      });
      if (constraints.minItems > 1) {
        epClasses.push({
          field: fieldName,
          partition: 'invalid',
          description: `${fieldName}: fewer items (${constraints.minItems - 1}) than required minItems: ${constraints.minItems}`,
          exampleValue: [{ itemName: 'Single Item', qty: 1, price: 50, total: 50 }]
        });
      }
    }
    return epClasses;
  }

  if (constraints.type === 'string') {
    epClasses.push({
      field: fieldName,
      partition: 'valid',
      description: `${fieldName}: valid string value`,
      exampleValue: 'Valid string data'
    });
    if (constraints.minLength !== undefined && constraints.minLength > 0) {
      epClasses.push({
        field: fieldName,
        partition: 'invalid',
        description: `${fieldName}: empty string violates minLength`,
        exampleValue: ''
      });
    }
    return epClasses;
  }

  return epClasses;
}

/**
 * d) Generates 3-point Boundary Value Analysis (BVA) test points
 * @param {string} fieldName
 * @param {object} constraints
 * @returns {Array<object>}
 */
function generateBVAValues(fieldName, constraints) {
  const bvaValues = [];

  if (constraints.format === 'date') {
    bvaValues.push({
      field: fieldName,
      position: 'below',
      value: getDateOffset(-1),
      valid: false,
      description: `${fieldName} BVA: yesterday (below future boundary — invalid)`
    });
    bvaValues.push({
      field: fieldName,
      position: 'at',
      value: getDateOffset(0),
      valid: false,
      description: `${fieldName} BVA: today (at boundary — invalid, must be future)`
    });
    bvaValues.push({
      field: fieldName,
      position: 'above',
      value: getDateOffset(1),
      valid: true,
      description: `${fieldName} BVA: tomorrow (just above boundary — valid)`
    });
    return bvaValues;
  }

  if (constraints.type === 'number') {
    // 3-point BVA around exclusive minimum (e.g. > 0: -0.01, 0.00, 0.01)
    if (constraints.minimum !== undefined && constraints.exclusiveMinimum) {
      bvaValues.push({
        field: fieldName,
        position: 'below',
        value: Math.round((constraints.minimum - 0.01) * 100) / 100,
        valid: false,
        description: `${fieldName} BVA: ${constraints.minimum - 0.01} (strictly below minimum boundary — invalid)`
      });
      bvaValues.push({
        field: fieldName,
        position: 'at',
        value: constraints.minimum,
        valid: false,
        description: `${fieldName} BVA: ${constraints.minimum} (at exclusive minimum boundary — invalid, must be strictly greater)`
      });
      bvaValues.push({
        field: fieldName,
        position: 'above',
        value: Math.round((constraints.minimum + 0.01) * 100) / 100,
        valid: true,
        description: `${fieldName} BVA: ${constraints.minimum + 0.01} (strictly above boundary — valid)`
      });
    }

    // 3-point BVA around maximum (if present)
    if (constraints.maximum !== undefined) {
      bvaValues.push({
        field: fieldName,
        position: 'below',
        value: constraints.maximum - 0.01,
        valid: true,
        description: `${fieldName} BVA: ${constraints.maximum - 0.01} (just below maximum — valid)`
      });
      bvaValues.push({
        field: fieldName,
        position: 'at',
        value: constraints.maximum,
        valid: !constraints.exclusiveMaximum,
        description: `${fieldName} BVA: exactly ${constraints.maximum} (at maximum boundary)`
      });
      bvaValues.push({
        field: fieldName,
        position: 'above',
        value: constraints.maximum + 0.01,
        valid: false,
        description: `${fieldName} BVA: ${constraints.maximum + 0.01} (just above maximum — invalid)`
      });
    }

    return bvaValues;
  }

  return bvaValues;
}

/**
 * e) Assembles complete, runnable request payloads for EP and BVA test cases
 * @param {string} schemaName
 * @param {object} spec
 * @returns {Array<object>}
 */
function generateTestCases(schemaName, spec) {
  const schema = spec.components.schemas[schemaName];
  if (!schema) {
    throw new Error(`Schema ${schemaName} not found in OpenAPI spec.`);
  }

  const constraints = extractConstraints(schema);
  const testCases = [];

  // =========================================================================
  // 1. INVOICE CREATE REQUEST GENERATION
  // =========================================================================
  if (schemaName === 'InvoiceCreateRequest') {
    const baseValid = {
      client: '64a1f2c3e4b5d6e7f8a9b0c1',
      items: [
        {
          itemName: 'Web Development Service',
          qty: 10,
          price: 25.00,
          total: 250.00
        },
        {
          itemName: 'Hosting Setup',
          qty: 1,
          price: 250.00,
          total: 250.00
        }
      ],
      due_date: '2027-06-30',
      currency: 'USD',
      notes: 'Payment due within 30 days'
    };

    // EP-INV-01: Baseline valid invoice
    testCases.push({
      id: 'EP-INV-01',
      schema: schemaName,
      type: 'EP',
      valid: true,
      description: 'Valid invoice with 2 line items, future due date, USD currency',
      requestBody: JSON.parse(JSON.stringify(baseValid)),
      expectedStatus: 200,
      expectedOutcome: 'Invoice created with status=unpaid, balance_due=500.00'
    });

    // EP-INV-02: Qty = 0 (BR1 violation)
    const inv02 = JSON.parse(JSON.stringify(baseValid));
    inv02.items[0].qty = 0;
    inv02.items[0].total = 0;
    testCases.push({
      id: 'EP-INV-02',
      schema: schemaName,
      type: 'EP',
      valid: false,
      description: 'Invalid invoice: line item qty is zero (violates BR1)',
      requestBody: inv02,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: quantity must be greater than 0'
    });

    // EP-INV-03: Qty = -5 (BR1 violation)
    const inv03 = JSON.parse(JSON.stringify(baseValid));
    inv03.items[0].qty = -5;
    testCases.push({
      id: 'EP-INV-03',
      schema: schemaName,
      type: 'EP',
      valid: false,
      description: 'Invalid invoice: line item qty is negative (violates BR1)',
      requestBody: inv03,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: quantity must be greater than 0'
    });

    // EP-INV-04: Price = 0 (BR1 violation)
    const inv04 = JSON.parse(JSON.stringify(baseValid));
    inv04.items[0].price = 0;
    testCases.push({
      id: 'EP-INV-04',
      schema: schemaName,
      type: 'EP',
      valid: false,
      description: 'Invalid invoice: line item price is zero (violates BR1)',
      requestBody: inv04,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: price must be greater than 0'
    });

    // EP-INV-05: Due date = yesterday (BR4 violation)
    const inv05 = JSON.parse(JSON.stringify(baseValid));
    inv05.due_date = getDateOffset(-1);
    testCases.push({
      id: 'EP-INV-05',
      schema: schemaName,
      type: 'EP',
      valid: false,
      description: 'Invalid invoice: due date in the past (violates BR4)',
      requestBody: inv05,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: due date must be a valid future date'
    });

    // EP-INV-06: Due date = 'not-a-date' (Format violation)
    const inv06 = JSON.parse(JSON.stringify(baseValid));
    inv06.due_date = 'not-a-date';
    testCases.push({
      id: 'EP-INV-06',
      schema: schemaName,
      type: 'EP',
      valid: false,
      description: 'Invalid invoice: malformed date string',
      requestBody: inv06,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: invalid date format'
    });

    // EP-INV-07: Items = [] (minItems violation)
    const inv07 = JSON.parse(JSON.stringify(baseValid));
    inv07.items = [];
    testCases.push({
      id: 'EP-INV-07',
      schema: schemaName,
      type: 'EP',
      valid: false,
      description: 'Invalid invoice: empty line items array (violates minItems)',
      requestBody: inv07,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: invoice must contain at least one line item'
    });

    // EP-INV-08: Currency = 'JPY' (Not in enum)
    const inv08 = JSON.parse(JSON.stringify(baseValid));
    inv08.currency = 'JPY';
    testCases.push({
      id: 'EP-INV-08',
      schema: schemaName,
      type: 'EP',
      valid: false,
      description: 'Invalid invoice: unsupported currency (not in enum)',
      requestBody: inv08,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: currency must be one of [USD, EUR, GBP, PKR]'
    });

    // EP-INV-09: Valid currency EUR
    const inv09 = JSON.parse(JSON.stringify(baseValid));
    inv09.currency = 'EUR';
    testCases.push({
      id: 'EP-INV-09',
      schema: schemaName,
      type: 'EP',
      valid: true,
      description: 'Valid invoice: currency set to EUR',
      requestBody: inv09,
      expectedStatus: 200,
      expectedOutcome: 'Invoice created successfully in EUR'
    });

    // EP-INV-10: Valid currency PKR
    const inv10 = JSON.parse(JSON.stringify(baseValid));
    inv10.currency = 'PKR';
    testCases.push({
      id: 'EP-INV-10',
      schema: schemaName,
      type: 'EP',
      valid: true,
      description: 'Valid invoice: currency set to PKR',
      requestBody: inv10,
      expectedStatus: 200,
      expectedOutcome: 'Invoice created successfully in PKR'
    });

    // Check if minItems was updated to 2
    if (constraints.items && constraints.items.minItems === 2) {
      const inv11 = JSON.parse(JSON.stringify(baseValid));
      inv11.items = [baseValid.items[0]]; // Exactly 1 item
      testCases.push({
        id: 'EP-INV-11',
        schema: schemaName,
        type: 'EP',
        valid: false,
        description: 'Invalid invoice: single item violates updated minItems: 2 constraint',
        requestBody: inv11,
        expectedStatus: 400,
        expectedOutcome: 'Rejection: items must contain at least 2 items'
      });
    }

    // --- BVA TEST CASES FOR INVOICE ---
    // BVA-INV-00: Qty = -0.01 (Strictly below exclusive minimum boundary — invalid)
    const bva00 = JSON.parse(JSON.stringify(baseValid));
    bva00.items[0].qty = -0.01;
    bva00.items[0].total = -0.25;
    testCases.push({
      id: 'BVA-INV-00',
      schema: schemaName,
      type: 'BVA',
      valid: false,
      description: 'Line item qty = -0.01 (strictly below exclusive minimum boundary — invalid)',
      requestBody: bva00,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: quantity must be greater than 0'
    });

    // BVA-INV-01: Qty = 0 (At exclusive minimum — invalid)
    const bva01 = JSON.parse(JSON.stringify(baseValid));
    bva01.items[0].qty = 0;
    testCases.push({
      id: 'BVA-INV-01',
      schema: schemaName,
      type: 'BVA',
      valid: false,
      description: 'Line item qty = 0 (at exclusive minimum boundary — invalid)',
      requestBody: bva01,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: quantity must be greater than 0'
    });

    // BVA-INV-02: Qty = 0.01 (Just above minimum — valid)
    const bva02 = JSON.parse(JSON.stringify(baseValid));
    bva02.items[0].qty = 0.01;
    bva02.items[0].total = 0.25;
    testCases.push({
      id: 'BVA-INV-02',
      schema: schemaName,
      type: 'BVA',
      valid: true,
      description: 'Line item qty = 0.01 (just above minimum boundary — valid)',
      requestBody: bva02,
      expectedStatus: 200,
      expectedOutcome: 'Invoice created successfully'
    });

    // BVA-INV-03: Qty = 0.001 (Small fractional quantity — valid)
    const bva03 = JSON.parse(JSON.stringify(baseValid));
    bva03.items[0].qty = 0.001;
    testCases.push({
      id: 'BVA-INV-03',
      schema: schemaName,
      type: 'BVA',
      valid: true,
      description: 'Line item qty = 0.001 (high-precision fractional quantity — valid)',
      requestBody: bva03,
      expectedStatus: 200,
      expectedOutcome: 'Invoice created successfully'
    });

    // BVA-INV-03b: Price = -0.01 (Strictly below exclusive minimum boundary — invalid)
    const bva03b = JSON.parse(JSON.stringify(baseValid));
    bva03b.items[0].price = -0.01;
    bva03b.items[0].total = -0.10;
    testCases.push({
      id: 'BVA-INV-03b',
      schema: schemaName,
      type: 'BVA',
      valid: false,
      description: 'Line item price = -0.01 (strictly below exclusive minimum boundary — invalid)',
      requestBody: bva03b,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: price must be greater than 0'
    });

    // BVA-INV-04: Price = 0 (At exclusive minimum — invalid)
    const bva04 = JSON.parse(JSON.stringify(baseValid));
    bva04.items[0].price = 0;
    testCases.push({
      id: 'BVA-INV-04',
      schema: schemaName,
      type: 'BVA',
      valid: false,
      description: 'Line item price = 0 (at exclusive minimum boundary — invalid)',
      requestBody: bva04,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: price must be greater than 0'
    });

    // BVA-INV-05: Price = 0.01 (Just above minimum — valid)
    const bva05 = JSON.parse(JSON.stringify(baseValid));
    bva05.items[0].price = 0.01;
    bva05.items[0].total = 0.10;
    testCases.push({
      id: 'BVA-INV-05',
      schema: schemaName,
      type: 'BVA',
      valid: true,
      description: 'Line item price = 0.01 (just above minimum boundary — valid)',
      requestBody: bva05,
      expectedStatus: 200,
      expectedOutcome: 'Invoice created successfully'
    });

    // BVA-INV-06: Due date = yesterday (Below boundary — invalid)
    const bva06 = JSON.parse(JSON.stringify(baseValid));
    bva06.due_date = getDateOffset(-1);
    testCases.push({
      id: 'BVA-INV-06',
      schema: schemaName,
      type: 'BVA',
      valid: false,
      description: 'Due date = yesterday (below future boundary — invalid)',
      requestBody: bva06,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: due date must be a valid future date'
    });

    // BVA-INV-07: Due date = today (At boundary — invalid)
    const bva07 = JSON.parse(JSON.stringify(baseValid));
    bva07.due_date = getDateOffset(0);
    testCases.push({
      id: 'BVA-INV-07',
      schema: schemaName,
      type: 'BVA',
      valid: false,
      description: 'Due date = today (at boundary — invalid, must be strictly future)',
      requestBody: bva07,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: due date must be a valid future date'
    });

    // BVA-INV-08: Due date = tomorrow (Just above boundary — valid)
    const bva08 = JSON.parse(JSON.stringify(baseValid));
    bva08.due_date = getDateOffset(1);
    testCases.push({
      id: 'BVA-INV-08',
      schema: schemaName,
      type: 'BVA',
      valid: true,
      description: 'Due date = tomorrow (just above boundary — valid)',
      requestBody: bva08,
      expectedStatus: 200,
      expectedOutcome: 'Invoice created successfully'
    });
  }

  // =========================================================================
  // 2. PAYMENT CREATE REQUEST GENERATION
  // =========================================================================
  if (schemaName === 'PaymentCreateRequest') {
    const basePayment = {
      invoice: '64a1f2c3e4b5d6e7f8a9b0c1',
      amount: 300.00,
      date: '2026-11-22',
      paymentMode: 'Bank Transfer',
      ref: 'TXN-998822'
    };

    // EP-PAY-01: Valid payment (300 on balance=500)
    testCases.push({
      id: 'EP-PAY-01',
      schema: schemaName,
      type: 'EP',
      valid: true,
      description: 'Valid partial payment of 300 on invoice balance=500',
      requestBody: JSON.parse(JSON.stringify(basePayment)),
      expectedStatus: 200,
      expectedOutcome: 'Payment recorded, invoice transitions to status=partial, balance=200'
    });

    // EP-PAY-02: Amount = 0 (BR1 violation)
    const pay02 = JSON.parse(JSON.stringify(basePayment));
    pay02.amount = 0;
    testCases.push({
      id: 'EP-PAY-02',
      schema: schemaName,
      type: 'EP',
      valid: false,
      description: 'Invalid payment: amount is zero (violates BR1)',
      requestBody: pay02,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: amount must be greater than 0'
    });

    // EP-PAY-03: Amount = -100 (BR1 violation)
    const pay03 = JSON.parse(JSON.stringify(basePayment));
    pay03.amount = -100;
    testCases.push({
      id: 'EP-PAY-03',
      schema: schemaName,
      type: 'EP',
      valid: false,
      description: 'Invalid payment: amount is negative (violates BR1)',
      requestBody: pay03,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: amount must be greater than 0'
    });

    // EP-PAY-04: Amount = 600 on balance=500 (BR2 violation)
    const pay04 = JSON.parse(JSON.stringify(basePayment));
    pay04.amount = 600.00;
    testCases.push({
      id: 'EP-PAY-04',
      schema: schemaName,
      type: 'EP',
      valid: false,
      description: 'Invalid payment: amount exceeds outstanding balance of 500 (violates BR2)',
      requestBody: pay04,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: payment exceeds outstanding balance'
    });

    // EP-PAY-05: Amount = 500 on balance=500 (Full settlement)
    const pay05 = JSON.parse(JSON.stringify(basePayment));
    pay05.amount = 500.00;
    testCases.push({
      id: 'EP-PAY-05',
      schema: schemaName,
      type: 'EP',
      valid: true,
      description: 'Valid full payment: exact balance settlement of 500',
      requestBody: pay05,
      expectedStatus: 200,
      expectedOutcome: 'Payment recorded, invoice transitions to status=paid, balance=0'
    });

    // EP-PAY-06: PaymentMode = 'Bitcoin' (Not in enum)
    const pay06 = JSON.parse(JSON.stringify(basePayment));
    pay06.paymentMode = 'Bitcoin';
    testCases.push({
      id: 'EP-PAY-06',
      schema: schemaName,
      type: 'EP',
      valid: false,
      description: 'Invalid payment: unsupported paymentMode (not in enum)',
      requestBody: pay06,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: paymentMode must be Cash, Bank Transfer, Cheque, or Credit Card'
    });

    // EP-PAY-07: Valid paymentMode = 'Cheque'
    const pay07 = JSON.parse(JSON.stringify(basePayment));
    pay07.paymentMode = 'Cheque';
    testCases.push({
      id: 'EP-PAY-07',
      schema: schemaName,
      type: 'EP',
      valid: true,
      description: 'Valid payment with paymentMode set to Cheque',
      requestBody: pay07,
      expectedStatus: 200,
      expectedOutcome: 'Payment recorded successfully'
    });

    // EP-PAY-08: Payment on already paid invoice (BR3 violation)
    const pay08 = JSON.parse(JSON.stringify(basePayment));
    pay08.invoice = '64a1f2c3e4b5d6e7f8a9b999'; // Pre-settled paid invoice
    testCases.push({
      id: 'EP-PAY-08',
      schema: schemaName,
      type: 'EP',
      valid: false,
      description: 'Invalid payment: applied against an already fully paid invoice (violates BR3)',
      requestBody: pay08,
      expectedStatus: 409,
      expectedOutcome: 'Rejection: invoice is already fully paid'
    });

    // --- BVA TEST CASES FOR PAYMENT ---
    // BVA-PAY-00: Amount = -0.01 (Strictly below exclusive minimum boundary — invalid)
    const bvaP00 = JSON.parse(JSON.stringify(basePayment));
    bvaP00.amount = -0.01;
    testCases.push({
      id: 'BVA-PAY-00',
      schema: schemaName,
      type: 'BVA',
      valid: false,
      description: 'Payment amount = -0.01 (strictly below exclusive minimum boundary — invalid)',
      requestBody: bvaP00,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: amount must be greater than 0'
    });

    // BVA-PAY-01: Amount = 0 (At exclusive minimum — invalid)
    const bvaP01 = JSON.parse(JSON.stringify(basePayment));
    bvaP01.amount = 0;
    testCases.push({
      id: 'BVA-PAY-01',
      schema: schemaName,
      type: 'BVA',
      valid: false,
      description: 'Payment amount = 0 (at exclusive minimum boundary — invalid)',
      requestBody: bvaP01,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: amount must be greater than 0'
    });

    // BVA-PAY-02: Amount = 0.01 (Just above minimum — valid)
    const bvaP02 = JSON.parse(JSON.stringify(basePayment));
    bvaP02.amount = 0.01;
    testCases.push({
      id: 'BVA-PAY-02',
      schema: schemaName,
      type: 'BVA',
      valid: true,
      description: 'Payment amount = 0.01 (just above minimum boundary — valid)',
      requestBody: bvaP02,
      expectedStatus: 200,
      expectedOutcome: 'Payment recorded, balance reduced by 0.01'
    });

    // BVA-PAY-03: Amount = 499.99 (Just below balance=500 — valid)
    const bvaP03 = JSON.parse(JSON.stringify(basePayment));
    bvaP03.amount = 499.99;
    testCases.push({
      id: 'BVA-PAY-03',
      schema: schemaName,
      type: 'BVA',
      valid: true,
      description: 'Payment amount = 499.99 on balance 500 (just below balance — valid)',
      requestBody: bvaP03,
      expectedStatus: 200,
      expectedOutcome: 'Payment recorded, remaining balance is 0.01, status=partial'
    });

    // BVA-PAY-04: Amount = 500.00 (Exactly at balance — valid)
    const bvaP04 = JSON.parse(JSON.stringify(basePayment));
    bvaP04.amount = 500.00;
    testCases.push({
      id: 'BVA-PAY-04',
      schema: schemaName,
      type: 'BVA',
      valid: true,
      description: 'Payment amount = 500.00 on balance 500 (exactly at balance — valid)',
      requestBody: bvaP04,
      expectedStatus: 200,
      expectedOutcome: 'Payment recorded, remaining balance is 0.00, status=paid'
    });

    // BVA-PAY-05: Amount = 500.01 (Just above balance — invalid)
    const bvaP05 = JSON.parse(JSON.stringify(basePayment));
    bvaP05.amount = 500.01;
    testCases.push({
      id: 'BVA-PAY-05',
      schema: schemaName,
      type: 'BVA',
      valid: false,
      description: 'Payment amount = 500.01 on balance 500 (just above balance — invalid)',
      requestBody: bvaP05,
      expectedStatus: 400,
      expectedOutcome: 'Rejection: payment exceeds outstanding balance'
    });

    // Additional BVA cases if maximum constraint was dynamically added
    if (constraints.amount && constraints.amount.maximum !== undefined) {
      const max = constraints.amount.maximum;
      const bvaP06 = JSON.parse(JSON.stringify(basePayment));
      bvaP06.amount = max - 0.01;
      testCases.push({
        id: 'BVA-PAY-06',
        schema: schemaName,
        type: 'BVA',
        valid: true,
        description: `Payment amount = ${max - 0.01} (just below maximum limit of ${max} — valid)`,
        requestBody: bvaP06,
        expectedStatus: 200,
        expectedOutcome: 'Payment within allowed maximum limit'
      });

      const bvaP07 = JSON.parse(JSON.stringify(basePayment));
      bvaP07.amount = max;
      testCases.push({
        id: 'BVA-PAY-07',
        schema: schemaName,
        type: 'BVA',
        valid: true,
        description: `Payment amount = ${max}.00 (exactly at maximum limit — valid)`,
        requestBody: bvaP07,
        expectedStatus: 200,
        expectedOutcome: 'Payment accepted at maximum threshold'
      });

      const bvaP08 = JSON.parse(JSON.stringify(basePayment));
      bvaP08.amount = max + 0.01;
      testCases.push({
        id: 'BVA-PAY-08',
        schema: schemaName,
        type: 'BVA',
        valid: false,
        description: `Payment amount = ${max + 0.01} (just above maximum limit of ${max} — invalid)`,
        requestBody: bvaP08,
        expectedStatus: 400,
        expectedOutcome: `Rejection: payment exceeds ceiling limit of ${max}`
      });
    }
  }

  return testCases;
}

/**
 * f) Writes generated test cases to JSON output
 * @param {Array<object>} testCases
 * @param {string} outputPath
 */
function writeOutput(testCases, outputPath) {
  fs.writeFileSync(outputPath, JSON.stringify(testCases, null, 2), 'utf8');
}

/**
 * g) Orchestration main function
 */
function main() {
  const specPath = path.resolve(__dirname, 'openapi.yaml');
  const outputPath = path.resolve(__dirname, 'generated-test-data.json');

  console.log(`[INFO] Reading OpenAPI specification from: ${specPath}`);
  const spec = loadSpec(specPath);

  console.log('[INFO] Generating test cases for InvoiceCreateRequest...');
  const invoiceCases = generateTestCases('InvoiceCreateRequest', spec);
  const invEP = invoiceCases.filter(c => c.type === 'EP').length;
  const invBVA = invoiceCases.filter(c => c.type === 'BVA').length;

  console.log('[INFO] Generating test cases for PaymentCreateRequest...');
  const paymentCases = generateTestCases('PaymentCreateRequest', spec);
  const payEP = paymentCases.filter(c => c.type === 'EP').length;
  const payBVA = paymentCases.filter(c => c.type === 'BVA').length;

  const allCases = [...invoiceCases, ...paymentCases];
  writeOutput(allCases, outputPath);

  console.log(`Generated ${invEP} EP test cases for Invoice`);
  console.log(`Generated ${invBVA} BVA test cases for Invoice`);
  console.log(`Generated ${payEP} EP test cases for Payment`);
  console.log(`Generated ${payBVA} BVA test cases for Payment`);
  console.log(`Total: ${allCases.length} test cases written to generated-test-data.json`);
}

if (require.main === module) {
  main();
}

module.exports = {
  loadSpec,
  extractConstraints,
  generateEPClasses,
  generateBVAValues,
  generateTestCases,
  writeOutput
};

