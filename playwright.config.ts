import { defineConfig, devices } from '@playwright/test'

/**
 * 一条命令全绿：npm run e2e
 * - mock 服务（FastAPI :8000）与 H5（Vite :5173）由 webServer 自动拉起
 * - reuseExistingServer: 本地已手动起过服务时直接复用，不冲突
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
  webServer: [
    {
      // 本机 8000 被其他服务占用，默认用 8011；可用 MOCK_PORT 覆盖
      command: `python3 -m uvicorn mocks.main:app --host 127.0.0.1 --port ${process.env.MOCK_PORT ?? '8011'} --log-level warning`,
      url: `http://127.0.0.1:${process.env.MOCK_PORT ?? '8011'}/health`,
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: `MOCK_ORIGIN=http://127.0.0.1:${process.env.MOCK_PORT ?? '8011'} npm --prefix h5 run dev`,
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: true,
      timeout: 90_000,
    },
  ],
  projects: [
    {
      name: 'mobile-chrome',
      use: {
        ...devices['Pixel 5'],
        // 本机 Ubuntu 26.04 超出 Playwright 官方支持范围（官方无 26.04 构建），
        // 因此复用已缓存的 chromium；干净机器上删掉此项即用 npx playwright install 的版本。
        launchOptions: process.env.PW_CHROME_PATH
          ? { executablePath: process.env.PW_CHROME_PATH }
          : {},
      },
    },
  ],
})
