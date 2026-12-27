import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

const demoRoot = __dirname
const workspaceRoot = resolve(demoRoot, '..', '..', '..')

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    port: 5175,
    strictPort: true,
  },
  resolve: {
    dedupe: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
    alias: [
      { find: /^react\/jsx-runtime$/, replacement: resolve(workspaceRoot, 'node_modules/react/jsx-runtime.js') },
      { find: /^react\/jsx-dev-runtime$/, replacement: resolve(workspaceRoot, 'node_modules/react/jsx-dev-runtime.js') },
      { find: /^react-dom\/client$/, replacement: resolve(workspaceRoot, 'node_modules/react-dom/client.js') },
      { find: /^react-dom\/test-utils$/, replacement: resolve(workspaceRoot, 'node_modules/react-dom/test-utils.js') },
      { find: /^react$/, replacement: resolve(workspaceRoot, 'node_modules/react/index.js') },
      { find: /^react-dom$/, replacement: resolve(workspaceRoot, 'node_modules/react-dom/index.js') },
    ],
  },
  test: {
    environment: 'jsdom',
  },
})
