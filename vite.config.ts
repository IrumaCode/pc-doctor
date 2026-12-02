import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      // El criterio de la fase 3 es sobre el motor: 90 % o más.
      include: ['src/engine/**/*.ts'],
      exclude: ['src/engine/**/*.test.ts', 'src/engine/test-utils.ts'],
      reporter: ['text-summary', 'text'],
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
    },
  },
})
