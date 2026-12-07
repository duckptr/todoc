import { defineConfig, devices } from '@playwright/test'

// 로컬은 설치된 Edge 사용(브라우저 다운로드 불필요), CI는 `npx playwright install chromium` 후 기본 Chromium 사용
const channel = process.env.CI ? undefined : 'msedge'
const PORT = 4173

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel,
    // GPU가 없는 CI에서도 WebGL(MapLibre) 지도를 소프트웨어 렌더링으로 검증
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'smoke', testMatch: /smoke\.spec\.ts/, use: { ...devices['Desktop Chrome'], channel } },
    { name: 'mobile', testMatch: /smoke\.spec\.ts/, use: { ...devices['Pixel 7'], channel } },
    {
      name: 'screenshots',
      testMatch: /screenshots\.spec\.ts/,
      use: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, channel },
    },
  ],
})
