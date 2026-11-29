// Database Reset and Test Seed Utility for IDURAR ERP/CRM
// Usage: node tests/team/data/db-reset.js
require('dotenv').config({ path: require('path').resolve(__dirname, '../../../backend/.variables.env') });
const mongoose = require('mongoose');

const DB_URI = process.env.DATABASE;

if (!DB_URI) {
  console.error("Error: DATABASE environment variable not defined in backend/.variables.env");
  process.exit(1);
}

async function resetTestData() {
  try {
    console.log("Connecting to MongoDB Atlas...");
    await mongoose.connect(DB_URI);
    console.log("Connected successfully.");

    const db = mongoose.connection.db;

    // Purge transactional collections without deleting admin accounts, roles, or core system settings
    const targetCollections = ['invoices', 'payments', 'clients', 'items', 'taxes'];
    
    for (const collName of targetCollections) {
      const collections = await db.listCollections({ name: collName }).toArray();
      if (collections.length > 0) {
        const result = await db.collection(collName).deleteMany({});
        console.log(`[CLEANED] ${collName}: Deleted ${result.deletedCount} documents.`);
      } else {
        console.log(`[SKIPPED] ${collName}: Collection does not exist.`);
      }
    }

    console.log("Test data purge complete. Core system configuration and admin credentials preserved.");
  } catch (error) {
    console.error("Database reset failed:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("Database connection closed.");
  }
}

resetTestData();

