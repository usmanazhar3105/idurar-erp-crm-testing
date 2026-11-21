import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['../tests/team/unit/**/*.test.js'],
    coverage: {
      provider: 'v8',
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100
      },
      reporter: ['text', 'lcov', 'html'],
      reportsDirectory: path.resolve(__dirname, '../coverage'),
      include: ['src/**/*.js', 'src/**/*.ts'],
      exclude: ['**/node_modules/**', '**/tests/**', 'src/setup/**']
    }
  }
});
