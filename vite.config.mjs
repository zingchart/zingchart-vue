import { fileURLToPath } from 'node:url'
import path from 'node:path'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vitejs.dev/config/
export default defineConfig({
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/ZingChart.vue'),
      name: 'ZingChart',
      fileName: (format) => `zingchartVue3.${format}.min.js`,
    },
    rollupOptions: {
      external: ['vue'],
      // The bundled zingchart library uses direct eval; that is not ours to fix.
      onwarn(warning, warn) {
        if (warning.code === 'EVAL' && /node_modules[\\/]zingchart/.test(warning.id || warning.loc?.file || '')) return
        warn(warning)
      },
      output: [
        {
          format: 'cjs',
          globals: { vue: 'Vue' },
        },
        {
          format: 'umd',
          name: 'zingchartVue3',
          globals: { vue: 'Vue' },
        },
      ]
    },
  },
  plugins: [vue()],
});
