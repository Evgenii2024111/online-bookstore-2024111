import {defineConfig} from 'vitest/config';
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          environment: 'node',
          include: ['tests/unit/**/*.test.ts']
        }
      },
      {
        test: {
          name: 'ui',
          environment: 'jsdom',
          include: ['tests/ui/**/*.test.tsx'],
          setupFiles: ['tests/ui/setup.ts']
        },
        esbuild: { jsx: 'automatic' }
      },
      {
        test: {
          name: 'catalog',
          environment: 'node',
          include: ['tests/001-catalog.test.ts']
        }
      },
      {
        test: {
          name: 'core-a',
          environment: 'node',
          include: [
            'tests/integration/fts.test.ts',
            'tests/integration/purchase.test.ts',
            'tests/integration/idempotency.test.ts',
            'tests/concurrency/**/*.test.ts'
          ],
          testTimeout: 30000
        }
      },
      {
        test: {
          name: 'core-b',
          environment: 'node',
          include: [
            'tests/integration/events.test.ts',
            'tests/integration/semantic.test.ts',
            'tests/integration/rag.test.ts',
            'tests/integration/courses.test.ts'
          ],
          testTimeout: 30000
        }
      }
    ]
  }
});
