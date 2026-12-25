import path from 'path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import JavaScriptObfuscator from 'javascript-obfuscator'
import { defineConfig, loadEnv, type Plugin } from 'vite'

function safeObfuscatorPlugin(): Plugin {
  return {
    name: 'safe-js-obfuscator',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      for (const [fileName, chunk] of Object.entries(bundle)) {
        // Keep large vendor bundles untouched for runtime/animation performance; obfuscate app chunks safely.
        if (chunk.type === 'chunk' && fileName.endsWith('.js') && chunk.code.length < 300_000) {
          const result = JavaScriptObfuscator.obfuscate(chunk.code, {
            compact: true,
            controlFlowFlattening: false,
            deadCodeInjection: false,
            debugProtection: false,
            selfDefending: false,
            renameGlobals: false,
            stringArray: true,
            stringArrayEncoding: ['base64'],
            stringArrayThreshold: 0.4,
            identifierNamesGenerator: 'hexadecimal',
          })
          chunk.code = result.getObfuscatedCode()
        }
      }
    },
  }
}

export default defineConfig(() => ({
  plugins: [react(), tailwindcss(), safeObfuscatorPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    sourcemap: false,
  },
  server: {
    proxy: {
      '^/api/((?:access|chat|admin|customer|database|scraping|sync|exports|urls|agents|rag)(?:/|$))': {
        target: loadEnv('development', process.cwd(), 'BOAT_CHAT_').BOAT_CHAT_ORIGIN || 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
}))
