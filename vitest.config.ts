import { defineConfig } from 'vitest/config'
import path from 'node:path'

const root = path.resolve(__dirname)

export default defineConfig({
  esbuild: {
    jsx: 'automatic',
  },
  resolve: {
    alias: [
      { find: '@shared', replacement: path.resolve(root, 'shared') },
      { find: '@', replacement: path.resolve(root, 'src') },
    ],
  },
  plugins: [
    {
      name: 'ts-source-for-js-imports',
      enforce: 'pre',
      async resolveId(source, importer, options) {
        if (!importer || !source.endsWith('.js')) return null
        const candidate = await this.resolve(source.slice(0, -3) + '.ts', importer, { ...options, skipSelf: true })
        return candidate || null
      },
    },
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup.js',
    testTimeout: 20000,
    include: ['tests/**/*.{test,spec}.{js,jsx,ts,tsx}'],
    exclude: ['tests/e2e/**', 'node_modules/**'],
  },
})
