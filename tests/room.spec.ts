import { expect, test as base, type Page } from '@playwright/test'

/** Fails on any console error, page error or request that leaves this site. */
const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const bad: string[] = []
    page.on('console', m => { if (m.type() === 'error') bad.push(m.text()) })
    page.on('pageerror', e => bad.push(e.message))
    page.on('request', r => { if (!/^(data|blob):|^http:\/\/localhost:4173\//.test(r.url())) bad.push(`outside request: ${r.url()}`) })
    await use(page)
    expect(bad).toEqual([])
  },
})
const state = (p: Page, s: string) => expect(p.locator('body')).toHaveAttribute('data-state', s, { timeout: 45_000 })
const hung = (p: Page) => p.evaluate(() => (window as any).xmas.decor.count as number)
const room = async (p: Page) => { await p.goto('/?mode=room&debug=1&skip=reveal&q=low'); await state(p, 'play') }

test('first screen, languages, then the full reveal', async ({ page }) => {
  await page.goto('/?mode=room&debug=1&q=low')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Christmas')
  await page.locator('.landing [data-lang=ta]').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ta')
  await page.locator('.landing [data-lang=en]').click()
  await page.locator('#start').click()
  await state(page, 'reveal')
  await state(page, 'play')
  await expect(page.locator('.greet')).toContainText('Christmas')
})

test('hang an ornament by tap and by drag, then undo', async ({ page }) => {
  await room(page)
  await page.locator('[data-sheet=decor]').click()
  await expect(page.locator('#s-decor img').first()).toHaveAttribute('src', /^data:image/)
  await page.waitForTimeout(900)
  await page.locator('[data-orn=red]').click()
  await expect.poll(() => hung(page)).toBe(1)
  const b = (await page.locator('[data-orn=bell]').boundingBox())!, w = page.viewportSize()!
  await page.mouse.move(b.x + 30, b.y + 40)
  await page.mouse.down()
  await page.mouse.move(b.x + 30, b.y - 30, { steps: 3 })
  await page.mouse.move(w.width / 2, w.height * 0.4, { steps: 5 })
  await page.mouse.up()
  await expect.poll(() => hung(page)).toBe(2)
  await page.locator('#undo').click()
  await expect.poll(() => hung(page)).toBe(1)
})

test('change the lights and the tree', async ({ page }) => {
  await room(page)
  await page.locator('[data-sheet=lights]').click()
  await page.locator('[data-mode="2"]').click()
  await expect(page.locator('[data-mode="2"]')).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => (window as any).xmas.lights.mode.value)).toBe(2)
  await page.locator('[data-style=snowy]').click()
  await expect(page.locator('[data-style=snowy]')).toHaveAttribute('aria-pressed', 'true')
})

test('open a gift, call Santa, take a photo', async ({ page }) => {
  await room(page)
  await page.locator('[data-sheet=magic]').click()
  await page.locator('[data-magic=gift]').click()
  await expect.poll(() => page.evaluate(() => (window as any).xmas.gifts.boxes.filter((b: any) => b.opened).length)).toBe(1)
  await page.locator('[data-sheet=magic]').click()
  await page.locator('[data-magic=santa]').click()
  await page.locator('#photo').click()
  await page.locator('#snap').click()
  await expect(page.locator('#d-shot img')).toBeVisible({ timeout: 20_000 })
  const size = await page.locator('#d-shot img').evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])
  expect(Math.min(...size)).toBeGreaterThan(500)
  await page.locator('#retake').click()
  await state(page, 'play')
})

test('snow globe and catch game open and close', async ({ page }) => {
  await room(page)
  await page.waitForTimeout(1500)
  await page.locator('[data-sheet=magic]').click()
  await page.locator('[data-magic=cinema]').click()
  await state(page, 'cinema')
  await page.locator('#cineX').click()
  await state(page, 'play')
  await page.locator('[data-sheet=magic]').click()
  await page.locator('[data-magic=game]').click()
  await state(page, 'game')
  await page.locator('[data-nudge="0.22"]').click()
  await page.locator('#gameX').click()
  await state(page, 'play')
})

test('record a video that really plays', async ({ page }) => {
  await room(page)
  await page.locator('#photo').click()
  await page.locator('#clip').click()
  await expect(page.locator('#recStop')).toBeVisible({ timeout: 15_000 })
  // The scene stays usable, and a change of canvas size must not end the recording.
  await expect(page.locator('body')).toHaveAttribute('data-state', 'play')
  await page.waitForTimeout(2500)
  await page.evaluate(() => (window as unknown as { room: { setPixelRatio(r: number): void } }).room.setPixelRatio(0.8))
  await page.waitForTimeout(3500)
  await page.locator('#photo').click()
  const v = page.locator('#d-shot video')
  await expect(v).toBeVisible({ timeout: 20_000 })
  await expect.poll(() => v.evaluate((x: HTMLVideoElement) => x.videoWidth), { timeout: 15_000 }).toBeGreaterThan(300)
  const [w, h] = await v.evaluate((x: HTMLVideoElement) => [x.videoWidth, x.videoHeight])
  expect([w! % 16, h! % 16]).toEqual([0, 0])
  await expect.poll(() => v.evaluate((x: HTMLVideoElement) => x.currentTime), { timeout: 15_000 }).toBeGreaterThan(0)
})
