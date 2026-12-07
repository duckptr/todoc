import { test, type Page } from '@playwright/test'

// PPT용 고해상도(2x) 스크린샷 — 최종 UI·실제 분석 데이터 기준
// 저장 위치: docs/screenshots/current/ (실행: npm run screenshots)
const dir = '../docs/screenshots/current'

async function settle(page: Page) {
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
}
async function mapReady(page: Page) {
  await page.locator('[data-map-ready="true"]').waitFor({ timeout: 20_000 })
  await page.waitForTimeout(1000) // 첫 렌더·등장 애니메이션
}
/** 지역명 라벨 위치(=입체 윗면) 좌표. 겹쳐서 숨겨진 라벨이어도 지도 위 위치는 같다 */
async function regionPoint(page: Page, name: string) {
  const b = (await page.getByRole('button', { name, exact: true }).boundingBox())!
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}
async function selectRegion(page: Page, name: string) {
  const p = await regionPoint(page, name)
  await page.mouse.click(p.x, p.y)
  await page.mouse.move(5, 895)
  await page.waitForTimeout(1700) // 카메라 이동(Fly-to)
}
// 클릭으로 생긴 포커스 링이 발표 자료에 남지 않도록 포커스 해제 후 촬영
async function shot(page: Page, name: string, fullPage = false) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await page.screenshot({ path: `${dir}/${name}.png`, fullPage })
}
const pageTab = (page: Page, name: string) => page.getByRole('tablist', { name: '강원 지도 보기' }).getByRole('tab', { name })
const drawer = (page: Page) => page.getByRole('complementary', { name: '선택한 시군 상세' })

test.describe('데스크톱 1440×900', () => {
  test('강원 지도: 3D 기본, 선택·Drawer, 프로그램, 2D, hover', async ({ page }) => {
    await page.goto('/#/')
    await settle(page)
    await mapReady(page)
    await shot(page, '01-map-3d')

    await selectRegion(page, '인제군')
    await shot(page, '02-map-3d-region-drawer')

    await drawer(page).getByRole('tab', { name: /보건 프로그램/ }).click()
    await page.waitForTimeout(500)
    await shot(page, '03-map-3d-drawer-programs')

    // 지표 막대 툴팁 (실제·예측·중앙값)
    await drawer(page).getByRole('tab', { name: '건강지표' }).click()
    await drawer(page).getByRole('group', { name: /^고혈압 진단경험률: 실제/ }).hover()
    await page.waitForTimeout(400)
    await shot(page, '04-map-drawer-indicator-tooltip')

    await drawer(page).getByRole('button', { name: '상세 닫기' }).click()
    const p = await regionPoint(page, '철원군')
    await page.mouse.move(p.x, p.y)
    await page.waitForTimeout(500)
    await shot(page, '05-map-3d-hover')

    await page.mouse.move(5, 895)
    await page.getByRole('button', { name: '2D 지도로 전환' }).click()
    await page.waitForTimeout(1300)
    await selectRegion(page, '정선군')
    await shot(page, '06-map-2d')
  })

  test('강원 지도 탭: 순위, 전국 평균 비교, 보건 프로그램', async ({ page }) => {
    await page.goto('/#/')
    await settle(page)
    await pageTab(page, '건강부담 순위').click()
    await page.waitForTimeout(900)
    await shot(page, '07-tab-rank')
    await pageTab(page, '전국 평균 비교').click()
    await page.waitForTimeout(500)
    await shot(page, '08-tab-average')
    await pageTab(page, '보건 프로그램').click()
    await page.waitForTimeout(700)
    await shot(page, '09-tab-programs')
  })

  test('전국 비교, 그래프 툴팁', async ({ page }) => {
    await page.goto('/#/compare')
    await settle(page)
    await page.waitForTimeout(700)
    await page.evaluate(() => window.scrollTo(0, 0))
    await shot(page, '10-compare', true)

    const card = page.locator('section', { has: page.locator('#scatter-title') })
    await card.scrollIntoViewIfNeeded()
    await page.getByRole('button', { name: /^인제군:/ }).hover()
    await page.waitForTimeout(400)
    await card.screenshot({ path: `${dir}/11-compare-tooltip.png` })
  })

  test('지역 유형(군집분석), 데이터 출처', async ({ page }) => {
    await page.goto('/#/clusters')
    await settle(page)
    await page.waitForTimeout(700)
    await page.evaluate(() => window.scrollTo(0, 0))
    await shot(page, '12-clusters', true)

    await page.goto('/#/sources')
    await settle(page)
    await page.waitForTimeout(700)
    await page.evaluate(() => window.scrollTo(0, 0))
    await shot(page, '13-sources', true)
  })
})

test.describe('모바일 390×844', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('모바일 3D 지도, Bottom Sheet, 전국 비교', async ({ page }) => {
    await page.goto('/#/')
    await settle(page)
    await mapReady(page)
    await shot(page, '14-mobile-map-3d')

    const p = await regionPoint(page, '정선군')
    await page.touchscreen.tap(p.x, p.y)
    await page.waitForTimeout(1700)
    await shot(page, '15-mobile-bottom-sheet')

    await page.goto('/#/compare')
    await settle(page)
    await page.waitForTimeout(600)
    await page.evaluate(() => window.scrollTo(0, 0))
    await shot(page, '16-mobile-compare', true)
  })
})

test('분석 상세 화면', async ({ page }) => {
  await page.goto('/#/analysis')
  await page.getByRole('heading', { name: '분석 상세' }).waitFor()
  await settle(page)
  await shot(page, '17-analysis-diagnostics')
  await page.getByRole('tab', { name: '모형 비교' }).click()
  await shot(page, '18-analysis-models')
  await page.getByRole('tab', { name: '군집과 PCA' }).click()
  await shot(page, '19-analysis-pca')
  await page.getByRole('tab', { name: '공간 분석' }).click()
  await shot(page, '20-analysis-spatial')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/analysis?region=정선군')
  await page.getByRole('tab', { name: '지역과 프로그램' }).waitFor()
  await settle(page)
  await shot(page, '21-mobile-analysis-region', true)
})
