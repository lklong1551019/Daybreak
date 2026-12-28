import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['{packages,scripts}/**/*.test.ts', 'apps/{job,web}/src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['packages/**/src/**/*.ts'],
      exclude: ['**/*.test.ts', '**/index.ts', '**/testing/**'],
      thresholds: {
        'packages/domain/src/**': { lines: 90, branches: 90, functions: 90, statements: 90 },
        'packages/application/src/**': { lines: 90, branches: 90, functions: 90, statements: 90 },
      },
    },
  },
})
