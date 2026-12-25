import { svelte } from '@sveltejs/vite-plugin-svelte';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [svelte()],
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    exclude: [
      ...configDefaults.exclude,
      'dist/**',
      'tests/e2e/**',
      'tests/accessibility/**',
      'scratch/**',
      'artifacts/**',
    ],
  },
});
