/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // 라이브러리와 분석 데이터는 자주 바뀌지 않으므로 별도 청크로 분리해 캐시 효율을 높인다
        manualChunks(id) {
          if (id.includes('node_modules')) return 'vendor'
          if (id.includes('/src/data/')) return 'data'
        },
      },
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
