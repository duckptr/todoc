/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // maplibre 청크(약 1.1MB, gzip 300kB)는 지도 화면에서만 지연 로딩되므로 경고 기준을 그 크기에 맞춘다
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        // 라이브러리와 분석 데이터는 자주 바뀌지 않으므로 별도 청크로 분리해 캐시 효율을 높인다
        manualChunks(id) {
          // WebGL 지도 엔진은 지도 화면에서만 지연 로딩되도록 따로 분리
          if (id.includes('node_modules/maplibre-gl')) return 'maplibre'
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
