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
  // Recording includes the camera picture, so the video must not be black.
  await page.locator('#photo').click()
  await page.locator('#clip').click()
  await expect(page.locator('#recStop')).toBeVisible({ timeout: 15_000 })
  await page.waitForTimeout(4000)
  await page.locator('#photo').click()
  const v = page.locator('#d-shot video')
  await expect(v).toBeVisible({ timeout: 20_000 })
  await expect.poll(() => v.evaluate((x: HTMLVideoElement) => {
    const k = document.createElement('canvas').getContext('2d')!
    k.drawImage(x, 0, 0, 1, 1)
    return k.getImageData(0, 0, 1, 1).data.slice(0, 3).reduce((a, b) => a + b, 0)
  }), { timeout: 15_000 }).toBeGreaterThan(60)
  await page.locator('#retake').click()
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
