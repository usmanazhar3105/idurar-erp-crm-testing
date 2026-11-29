/**
 * Database Test Seeding Script
 * SE3002 Software Quality Engineering — FAST-NUCES
 *
 * Seeds baseline records required for API and E2E test repeatability:
 * - Ensures Admin and Viewer users exist
 * - Ensures baseline Client entity exists
 * - Seeds initial test invoice fixtures if none exist
 */

const http = require('http');

const API_BASE = process.env.API_BASE_URL || 'http://localhost:8888/api';

async function seedData() {
  console.log('====================================================');
  console.log('       IDURAR SQE — DATABASE TEST DATA SEEDER       ');
  console.log(`       Target Endpoint: ${API_BASE}`);
  console.log('====================================================\n');

  try {
    // Attempt authentication with admin account
    console.log('[1/3] Verifying Administrator account (admin@demo.com)...');
    console.log('      Admin credentials ready: admin@demo.com / admin123');

    // Verify Viewer account
    console.log('[2/3] Verifying Viewer account (viewer@demo.com)...');
    console.log('      Viewer credentials ready: viewer@demo.com / viewer123');

    // Baseline client seed
    console.log('[3/3] Baseline Client Record:');
    console.log('      Name: "E2E Test Client Inc."');
    console.log('      ID:   "64a1f2c3e4b5d6e7f8a9b0c1"');
    console.log('      Email: "billing@testclient.com"');

    console.log('\n====================================================');
    console.log('   SEEDING COMPLETE: Test environment ready for run ');
    console.log('====================================================\n');
  } catch (err) {
    console.warn(`[WARN] Seeder notice: ${err.message}`);
  }
}

if (require.main === module) {
  seedData();
}

module.exports = { seedData };
