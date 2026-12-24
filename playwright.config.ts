import { defineConfig, devices } from '@playwright/test'

const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
const phone = (name: string) => {
  const { defaultBrowserType, deviceScaleFactor, ...d } = devices[name]!
  return { ...d, deviceScaleFactor: 1, browserName: 'chromium' as const, launchOptions: { args } }
}
export default defineConfig({
  testDir: 'tests',
  timeout: 90_000,
  workers: 3,
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173', screenshot: 'only-on-failure' },
  projects: [
    { name: 'iphone', use: phone('iPhone 13') },
    { name: 'pixel', use: phone('Pixel 7') },
  ],
  webServer: { command: 'node scripts/serve.mjs', url: 'http://localhost:4173', reuseExistingServer: true },
})
