import { test } from '@playwright/test'

// PPT용 고해상도(2x) 스크린샷. 저장 위치: docs/screenshots/<SHOT_DIR 또는 current>/
const dir = `../docs/screenshots/${process.env.SHOT_DIR ?? 'current'}`

const pages = [
  { name: '01-map', path: '/#/' },
  { name: '03-compare', path: '/#/compare' },
  { name: '04-clusters', path: '/#/clusters' },
  { name: '05-sources', path: '/#/sources' },
]

for (const p of pages) {
  test(p.name, async ({ page }) => {
    await page.goto(p.path)
    await page.getByRole('heading', { level: 1 }).waitFor()
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `${dir}/${p.name}.png`, fullPage: true })
  })
}

test('02-map-region-selected', async ({ page }) => {
  await page.goto('/#/')
  await page.getByRole('button', { name: '인제군', exact: true }).first().click()
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.mouse.move(0, 0)
  await page.screenshot({ path: `${dir}/02-map-region-selected.png`, fullPage: true })
})

for (const p of [
  { name: '06-mobile-map', path: '/#/', select: '정선군' },
  { name: '07-mobile-compare', path: '/#/compare' },
]) {
  test(p.name, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(p.path)
    await page.getByRole('heading', { level: 1 }).waitFor()
    if (p.select) await page.locator(`svg path[aria-label="${p.select}"]`).click()
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `${dir}/${p.name}.png`, fullPage: true })
  })
}

// 인터랙션 상태 (hover) — 발표 자료용
test('08-map-hover', async ({ page }) => {
  await page.goto('/#/')
  await page.locator('svg path[aria-label="정선군"]').click()
  await page.locator('svg path[aria-label="철원군"]').hover()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${dir}/08-map-hover.png` })
})

test('09-compare-hover', async ({ page }) => {
  await page.goto('/#/compare')
  await page.getByRole('heading', { level: 1 }).waitFor()
  const card = page.locator('section', { has: page.locator('#scatter-title') })
  await card.scrollIntoViewIfNeeded()
  await page.waitForTimeout(500) // 페이지 등장 애니메이션이 끝난 뒤
  await page.getByRole('button', { name: /^인제군:/ }).hover()
  await page.waitForTimeout(400)
  await card.screenshot({ path: `${dir}/09-compare-hover.png` })
})
