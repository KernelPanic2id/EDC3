import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: 'mongodb://localhost:27017/visiplus_test',
      JWT_SECRET: 'test-secret-key-at-least-32-characters',
    },
    setupFiles: ['./tests/setup.ts'],
    // The first run of the suite triggers a one-time MongoDB binary download
    // (mongodb-memory-server, ~500MB) which can take several minutes on a
    // fresh machine. The default 10s hook timeout is only enough once that
    // binary is cached locally, so it is raised here to avoid false failures
    // on a clean install.
    hookTimeout: 120_000,
    testTimeout: 30_000,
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

