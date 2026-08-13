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
    // (mongodb-memory-server, ~500MB) which can take a couple of minutes on a
    // fresh machine. The default 10s hook timeout is only enough once that
    // binary is cached locally, so it is raised here to avoid false failures
    // on a clean install.
    hookTimeout: 180_000,
    testTimeout: 30_000,
    // Each test file starts its own MongoMemoryServer instance (see
    // tests/setup.ts) and they all share the same on-disk binary cache
    // (~/.cache/mongodb-binaries). Running files in parallel means several
    // processes try to download/lock/rename that same cached binary at once
    // on the very first run, which fails. Running files sequentially avoids
    // that race entirely; once the binary is cached, subsequent runs start
    // in a couple of seconds regardless.
    fileParallelism: false,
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

