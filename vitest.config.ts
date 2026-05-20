import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    testTimeout: 15_000,
    hookTimeout: 30_000,
    include: ['__tests__/**/*.test.ts'],
    // Integration tests assume `npm run dev` is running on :3000.
    // They share a single Postgres DB and reset its state via beforeEach;
    // running test FILES in parallel would let one file's resetDb wipe
    // another file's seed mid-flight. Serialize at the file level; tests
    // within a file already run sequentially.
    fileParallelism: false,
    pool: 'forks',
  },
});
