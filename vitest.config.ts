import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: [
      'tests/team/unit/**/*.test.js',
      'tests/team/api/recovery.test.js'
    ],
    exclude: [
      '**/node_modules/**',
      'tests/team/api/invoice-api.test.js',
      'tests/team/e2e/**',
      'tests/team/security/role-access.spec.ts',
      '**/*.spec.ts',
      '**/*.spec.js'
    ],
    coverage: {
      provider: 'v8',
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100
      },
      reporter: ['text', 'json', 'lcov', 'html'],
      reportsDirectory: './reports/coverage',
      include: [
        'backend/src/modules/invoiceLogic.js',
        'backend/src/modules/paymentLogic.js'
      ],
      exclude: [
        '**/node_modules/**',
        'backend/src/setup/**',
        '**/tests/**'
      ]
    }
  }
});
