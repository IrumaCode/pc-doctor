import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  build: {
    // La escena 3D (three, react-three) va en un solo archivo que se carga en
    // diferido, después de pintar la interfaz. Separarlo más hace que la
    // agrupación arrastre React a ese archivo y obliga a precargarlo.
    chunkSizeWarningLimit: 1200,
  },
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
