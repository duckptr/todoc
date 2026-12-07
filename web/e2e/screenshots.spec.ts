import { test, type Page } from '@playwright/test'

// PPT용 고해상도(2x) 스크린샷. 저장 위치: docs/screenshots/<SHOT_DIR 또는 current>/
const dir = `../docs/screenshots/${process.env.SHOT_DIR ?? 'current'}`

async function settle(page: Page) {
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
}
async function mapReady(page: Page) {
  await page.locator('[data-map-ready="true"]').waitFor({ timeout: 20_000 })
  await page.waitForTimeout(900) // 첫 렌더·등장 애니메이션
}
const label = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

const pages = [
  { name: '03-compare', path: '/#/compare' },
  { name: '04-clusters', path: '/#/clusters' },
  { name: '05-sources', path: '/#/sources' },
]

for (const p of pages) {
  test(p.name, async ({ page }) => {
    await page.goto(p.path)
    await settle(page)
    await page.waitForTimeout(600)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `${dir}/${p.name}.png`, fullPage: true })
  })
}

test('01-map', async ({ page }) => {
  await page.goto('/#/')
  await settle(page)
  await mapReady(page)
  await page.screenshot({ path: `${dir}/01-map.png` })
})

test('02-map-region-selected', async ({ page }) => {
  await page.goto('/#/')
  await settle(page)
  await mapReady(page)
  await label(page, '인제군').click()
  await page.mouse.move(700, 880)
  await page.waitForTimeout(1600) // fly-to
  await page.screenshot({ path: `${dir}/02-map-region-selected.png` })
})

test('08-map-hover', async ({ page }) => {
  await page.goto('/#/')
  await settle(page)
  await mapReady(page)
  await label(page, '정선군').click()
  await page.waitForTimeout(1400)
  await label(page, '평창군').hover()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${dir}/08-map-hover.png` })
})

test('10-map-3d', async ({ page }) => {
  await page.goto('/#/')
  await settle(page)
  await mapReady(page)
  await page.getByRole('button', { name: '3D 지도로 전환' }).click()
  await page.waitForTimeout(1200)
  await page.mouse.move(700, 880)
  await page.screenshot({ path: `${dir}/10-map-3d.png` })
  await label(page, '인제군').click()
  await page.mouse.move(700, 880)
  await page.waitForTimeout(1700)
  await page.screenshot({ path: `${dir}/11-map-3d-selected.png` })
})

test('12-map-tab-rank', async ({ page }) => {
  await page.goto('/#/')
  await settle(page)
  await page.getByRole('tab', { name: '건강부담 순위' }).click()
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${dir}/12-map-tab-rank.png` })
})

test('13-map-tab-programs', async ({ page }) => {
  await page.goto('/#/')
  await settle(page)
  await page.getByRole('tablist', { name: '강원 지도 보기' }).getByRole('tab', { name: '보건 프로그램' }).click()
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${dir}/13-map-tab-programs.png` })
})

test('14-sidebar-collapsed', async ({ page }) => {
  await page.goto('/#/')
  await settle(page)
  await page.getByRole('button', { name: '사이드바 접기' }).click()
  await mapReady(page)
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${dir}/14-sidebar-collapsed.png` })
})

test('06-mobile-map', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/')
  await settle(page)
  await mapReady(page)
  await page.screenshot({ path: `${dir}/06-mobile-map.png` })
  await label(page, '정선군').click()
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `${dir}/06b-mobile-bottom-sheet.png` })
})

test('07-mobile-compare', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/compare')
  await settle(page)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: `${dir}/07-mobile-compare.png`, fullPage: true })
})

test('09-compare-hover', async ({ page }) => {
  await page.goto('/#/compare')
  await settle(page)
  const card = page.locator('section', { has: page.locator('#scatter-title') })
  await card.scrollIntoViewIfNeeded()
  await page.waitForTimeout(500) // 페이지 등장 애니메이션이 끝난 뒤
  await page.getByRole('button', { name: /^인제군:/ }).hover()
  await page.waitForTimeout(400)
  await card.screenshot({ path: `${dir}/09-compare-hover.png` })
})
