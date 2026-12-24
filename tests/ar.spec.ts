import { devices, expect, test } from '@playwright/test'

// Runs the real AR engine on Chromium's fake camera, under the production security headers.
// It proves the wiring, not tracking quality: only a real phone can show that.
const { defaultBrowserType, deviceScaleFactor, ...pixel } = devices['Pixel 7']!
const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream']
test.use({ ...pixel, launchOptions: { args: [...gl, '--use-fake-ui-for-media-stream'] } })
test.beforeEach(({}, info) => { test.skip(info.project.name !== 'pixel', 'one device is enough') })

test('scan, place, grow, play', async ({ page, context }) => {
  await context.grantPermissions(['camera', 'accelerometer', 'gyroscope', 'magnetometer'])
  // The fake camera is not marked as a rear camera, so drop that one constraint.
  await page.addInitScript(() => {
    const m = navigator.mediaDevices, get = m.getUserMedia.bind(m)
    m.getUserMedia = c => { delete (c!.video as MediaTrackConstraints).facingMode; return get(c) }
  })
  const bad: string[] = []
  page.on('pageerror', e => bad.push(e.message))
  page.on('console', m => { if (m.type() === 'error') bad.push(m.text()) })
  page.on('request', r => { if (!/^(data|blob):|^http:\/\/localhost:4173\//.test(r.url())) bad.push(r.url()) })
  await page.goto('/?debug=1&q=low')
  await page.locator('#start').tap()
  const body = page.locator('body')
  // Camera access is already granted here, so the guide is skipped.
  await expect(body).toHaveAttribute('data-state', 'placing', { timeout: 45_000 })
  await page.touchscreen.tap(200, 500)
  await expect(body).toHaveAttribute('data-state', 'play', { timeout: 40_000 })
  await expect(page.locator('#again')).toBeVisible()
  await page.locator('#again').tap()
  await expect(body).toHaveAttribute('data-state', /scanning|placing/)
  expect(bad).toEqual([])
})

test('refused access explains the fix, then opens the 3D room', async ({ page }) => {
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('no', 'NotAllowedError') } })
  await page.goto('/?debug=1&q=low')
  await page.locator('#start').tap()
  await expect(page.locator('#d-guide')).toContainText('Allow the camera')
  await page.locator('#allow').tap()
  await expect(page.locator('#d-fix')).toContainText('Permissions', { timeout: 30_000 })
  await page.locator('#fix3d').tap()
  await expect(page.locator('body')).toHaveAttribute('data-state', 'play', { timeout: 45_000 })
})
