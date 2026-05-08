import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    // Runs in each Vitest worker before test files are evaluated.
    // Patches the Node require cache so require('lamejs') returns a stub
    // instead of the real CJS library (which uses undeclared browser globals).
    setupFiles: ['./lib/__tests__/setup/patchLamejs.mjs'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
