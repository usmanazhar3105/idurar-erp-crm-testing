import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: [
      '../tests/team/unit/**/*.test.js',
      '../tests/team/api/recovery.test.js'
    ],
    exclude: [
      '**/node_modules/**',
      '../tests/team/api/invoice-api.test.js',
      '../tests/team/e2e/**',
      '../tests/team/security/role-access.spec.ts',
      '**/*.spec.ts'
    ],
    coverage: {
      provider: 'v8',
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100
      },
      reporter: ['text', 'lcov', 'html', 'json'],
      reportsDirectory: path.resolve(__dirname, '../reports/coverage'),
      include: [
        'src/modules/invoiceLogic.js',
        'src/modules/paymentLogic.js'
      ],
      exclude: ['**/node_modules/**', '**/tests/**', 'src/setup/**']
    }
  }
});
