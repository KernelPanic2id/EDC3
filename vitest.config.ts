import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    // Dummy, non-secret values so `env.ts` validation passes during tests.
    // The real MongoDB connection is provided per-test by mongodb-memory-server
    // in tests/setup.ts; these values are never used to reach a real database.
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: 'mongodb://localhost:27017/visiplus_test',
      JWT_SECRET: 'test-secret-key-at-least-32-characters',
    },
    setupFiles: ['./tests/setup.ts'],
    pool: 'forks',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'tests/',
        'dist/',
        '**/*.test.ts',
        '**/*.spec.ts',
      ],
    },
  },
  esbuild: {
    target: 'node18',
  },
});

