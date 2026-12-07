import { expect, test } from '@playwright/test'

// 기존 기능이 동작하는지 확인하는 스모크 테스트 (UI 리뉴얼 전후 공통)
test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => {
    throw e
  })
})

test('강원 지도: 헤드라인, 지도 선택, 상세 패널, 지표 전환, 순위', async ({ page }) => {
  await page.goto('/#/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('강원 18개 시군 중 15곳')
  const regions = page.locator('svg path[role="button"]')
  await expect(regions).toHaveCount(18)

  await page.locator('svg path[aria-label="인제군"]').click()
  await expect(page.getByRole('heading', { name: '인제군', level: 2 })).toBeVisible()
  await expect(page.getByText('우선 검토할 보건 프로그램')).toBeVisible()

  const smoking = page.getByRole('radio', { name: '현재흡연율' })
  await smoking.click()
  await expect(smoking).toBeChecked()

  // 순위 목록에서 지역을 누르면 패널이 바뀐다
  await page.getByRole('listitem').getByRole('button', { name: /횡성군/ }).click()
  await expect(page.getByRole('heading', { name: '횡성군', level: 2 })).toBeVisible()
})

test('지도 지역은 키보드(Enter)로도 선택된다', async ({ page }) => {
  await page.goto('/#/')
  const r = page.locator('svg path[aria-label="춘천시"]')
  await r.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: '춘천시', level: 2 })).toBeVisible()
})

test('전국 비교: 산점도 229개 점과 지표 전환', async ({ page }) => {
  await page.goto('/#/compare')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('229')
  await expect(page.locator('svg circle[data-point]')).toHaveCount(229)
  const btn = page.getByRole('radio', { name: '비만율' })
  await btn.click()
  await expect(btn).toBeChecked()
})

test('지역 유형: 4개 군집 표', async ({ page }) => {
  await page.goto('/#/clusters')
  for (const name of ['고소득 도시형', '젊은 도시형', '고령 농촌형', '건강 취약형']) {
    await expect(page.getByRole('cell', { name: new RegExp(name) })).toBeVisible()
    await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible()
  }
})

test('데이터 출처: 출처 4건과 분석의 한계', async ({ page }) => {
  await page.goto('/#/sources')
  await expect(page.getByRole('link', { name: /지역사회건강조사/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /근로소득/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: '분석의 한계' })).toBeVisible()
})

test('내비게이션으로 모든 페이지 이동', async ({ page }) => {
  await page.goto('/#/')
  for (const [label, path] of [['전국 비교', '#/compare'], ['지역 유형', '#/clusters'], ['데이터 출처', '#/sources'], ['강원 지도', '#/']]) {
    const nav = page.getByRole('navigation')
    if (!(await nav.getByRole('link', { name: label }).isVisible())) {
      await page.getByRole('button', { name: /메뉴/ }).click()
    }
    await nav.getByRole('link', { name: label }).click()
    await expect(page).toHaveURL((url) => url.hash === path)
  }
})

test.describe('인터랙션', () => {
  test('지도 hover: 지역 강조와 실제 값 툴팁', async ({ page, isMobile }) => {
    test.skip(isMobile, '마우스 hover 전용')
    await page.goto('/#/')
    await page.locator('svg path[aria-label="인제군"]').hover()
    await expect(page.locator('path.region-lift')).toHaveCount(1)
    await expect(page.getByText('인제군 · 예측 대비 건강부담')).toBeVisible()
  })

  test('산점도 hover: 지역 이름·값 툴팁과 보조선', async ({ page, isMobile }) => {
    test.skip(isMobile, '마우스 hover 전용')
    await page.goto('/#/compare')
    await page.getByRole('button', { name: /^인제군:/ }).hover()
    await expect(page.getByText('강원특별자치도 인제군', { exact: true })).toBeVisible()
    await expect(page.locator('[aria-live="polite"]')).toContainText('강원특별자치도 인제군')
  })

  test('지표 막대 툴팁: 실제·예측·중앙값', async ({ page, isMobile }) => {
    test.skip(isMobile, '마우스 hover 전용')
    await page.goto('/#/')
    await page.locator('svg path[aria-label="인제군"]').click()
    await page.getByRole('group', { name: /^현재흡연율: 실제/ }).hover()
    await expect(page.getByRole('tooltip')).toContainText('전국 중앙값')
  })

  test('모바일: 지도에서 선택하면 상세 패널로 이동', async ({ page, isMobile }) => {
    test.skip(!isMobile, '좁은 화면 전용')
    await page.goto('/#/')
    await page.locator('svg path[aria-label="정선군"]').click()
    await expect(page.getByRole('heading', { name: '정선군', level: 2 })).toBeInViewport()
  })

  test('prefers-reduced-motion: 전환 효과 없이 정상 동작', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/#/compare')
    await page.getByRole('radio', { name: '비만율' }).click()
    const dur = await page.locator('.pt-move').first().evaluate((el) => getComputedStyle(el).transitionDuration)
    expect(parseFloat(dur)).toBeLessThan(0.01)
    await page.getByRole('navigation').getByRole('link', { name: '지역 유형' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('전국 시군구 유형 분류')
  })
})
