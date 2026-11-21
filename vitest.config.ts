import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/team/**/*.test.{js,ts}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'lcov', 'html'],
      reportsDirectory: './coverage',
      include: ['backend/src/**/*.js'],
      exclude: [
        '**/node_modules/**',
        'backend/src/setup/**',
        '**/tests/**'
      ],
      all: true
    }
  }
});
