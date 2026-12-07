import { expect, test } from '@playwright/test'

// 기존 기능이 동작하는지 확인하는 스모크 테스트 (UI 리뉴얼 전후 공통)
test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => {
    throw e
  })
})

const drawer = (page: import('@playwright/test').Page) => page.getByRole('complementary', { name: '선택한 시군 상세' })
const mapReady = (page: import('@playwright/test').Page) => expect(page.locator('[data-map-ready="true"]')).toBeVisible({ timeout: 20_000 })

test('강원 지도: 헤드라인, WebGL 지도 선택, 상세 Drawer, 지표 전환, 탭', async ({ page }) => {
  await page.goto('/#/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('강원 18개 시군 중 15곳')
  await mapReady(page)
  await expect(page.locator('.maplibregl-canvas')).toBeVisible()
  await expect(page.locator('button.map-label')).toHaveCount(18)

  // 지역을 선택하기 전에는 상세 패널이 없다
  await expect(drawer(page)).toHaveCount(0)
  await page.getByRole('button', { name: '인제군', exact: true }).click()
  await expect(drawer(page).getByRole('heading', { name: '인제군', level: 2 })).toBeVisible()
  await drawer(page).getByRole('tab', { name: /보건 프로그램/ }).click()
  await expect(drawer(page).getByText('우선 검토할 보건 프로그램')).toBeVisible()
  await drawer(page).getByRole('button', { name: '상세 닫기' }).click()
  await expect(drawer(page)).toHaveCount(0)

  const smoking = page.getByRole('radio', { name: '현재흡연율' })
  await smoking.click()
  await expect(smoking).toBeChecked()

  // 순위 탭에서 지역을 누르면 패널이 바뀐다
  await page.getByRole('tab', { name: '건강부담 순위' }).click()
  await page.getByRole('listitem').getByRole('button', { name: /횡성군/ }).click()
  await expect(drawer(page).getByRole('heading', { name: '횡성군', level: 2 })).toBeVisible()
  // Esc로 닫기
  await page.keyboard.press('Escape')
  await expect(drawer(page)).toHaveCount(0)

  // 전국 평균 비교·보건 프로그램 탭
  await page.getByRole('tab', { name: '전국 평균 비교' }).click()
  await expect(page.getByRole('heading', { name: '강원 평균과 전국 평균' })).toBeVisible()
  await page.getByRole('tablist', { name: '강원 지도 보기' }).getByRole('tab', { name: '보건 프로그램' }).click()
  await expect(page.getByRole('article').first()).toBeVisible()
})

test('지도 지역은 키보드(Enter)로도 선택된다', async ({ page }) => {
  await page.goto('/#/')
  await mapReady(page)
  const r = page.getByRole('button', { name: '춘천시', exact: true })
  await r.focus()
  await page.keyboard.press('Enter')
  await expect(drawer(page).getByRole('heading', { name: '춘천시', level: 2 })).toBeVisible()
})

test('WebGL 미지원 대체: 기존 SVG 지도로 선택', async ({ page }) => {
  await page.goto('/?map=svg#/')
  await expect(page.locator('[data-map-fallback="svg"]')).toBeVisible()
  await expect(page.locator('svg path[role="button"]')).toHaveCount(18)
  await page.locator('svg path[aria-label="인제군"]').click()
  await expect(drawer(page).getByRole('heading', { name: '인제군', level: 2 })).toBeVisible()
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
  test('지도 hover: 라벨과 WebGL 지역 위에서 실제 값 툴팁', async ({ page, isMobile }) => {
    test.skip(isMobile, '마우스 hover 전용')
    await page.goto('/#/')
    await mapReady(page)
    await page.getByRole('button', { name: '인제군', exact: true }).hover()
    await expect(page.locator('[data-map-tooltip]')).toContainText('인제군 · 예측 대비 건강부담')
    await page.mouse.move(0, 0)
    // 캔버스 위(라벨 아래쪽 지역 내부)에서도 지역을 인식한다
    const box = (await page.getByRole('button', { name: '인제군', exact: true }).boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 22)
    await expect(page.locator('[data-map-tooltip]')).toContainText('예측 대비 건강부담')
  })

  test('기본 3D, 2D/3D 전환과 초기 위치', async ({ page, isMobile }) => {
    test.skip(isMobile, '데스크톱 컨트롤 확인')
    await page.goto('/#/')
    await mapReady(page)
    // 기본은 3D (Fill Extrusion)
    await expect(page.locator('[data-map-view="3d"]')).toBeVisible()
    await expect(page.getByText('장식 효과')).toBeVisible()
    await page.getByRole('button', { name: '확대' }).click()
    await page.getByRole('button', { name: '초기 위치로' }).click()
    await page.getByRole('button', { name: '2D 지도로 전환' }).click()
    await expect(page.locator('[data-map-view="2d"]')).toBeVisible()
    await page.getByRole('button', { name: '3D 지도로 전환' }).click()
    await expect(page.locator('[data-map-view="3d"]')).toBeVisible()
  })

  test('사이드바 접기·펼치기', async ({ page, isMobile }) => {
    test.skip(isMobile, '데스크톱 사이드바')
    await page.goto('/#/')
    await page.getByRole('button', { name: '사이드바 접기' }).click()
    await page.getByRole('navigation').getByRole('link', { name: '전국 비교' }).click()
    await expect(page).toHaveURL((url) => url.hash === '#/compare')
    await page.getByRole('button', { name: '사이드바 펼치기' }).click()
    await expect(page.getByRole('button', { name: '사이드바 접기' })).toBeVisible()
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
    await mapReady(page)
    await page.getByRole('button', { name: '인제군', exact: true }).click()
    await page.getByRole('group', { name: /^현재흡연율: 실제/ }).hover()
    await expect(page.getByRole('tooltip')).toContainText('전국 중앙값')
  })

  test('모바일: 지도에서 선택하면 Bottom Sheet로 상세 표시', async ({ page, isMobile }) => {
    test.skip(!isMobile, '좁은 화면 전용')
    await page.goto('/#/')
    await mapReady(page)
    // 좁은 화면에서는 겹치는 지역명이 숨겨질 수 있으므로 지도(WebGL)의 해당 지역을 직접 탭한다
    const box = (await page.getByRole('button', { name: '정선군', exact: true }).boundingBox())!
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    await expect(drawer(page).getByRole('heading', { name: '정선군', level: 2 })).toBeInViewport()
    await drawer(page).getByRole('button', { name: '상세 닫기' }).click()
    await expect(drawer(page)).toHaveCount(0)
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

test('분석 상세에서 모형, 공간 결과, 지역 근거와 다운로드 확인', async ({ page }) => {
  await page.goto('/#/analysis')
  await expect(page.getByRole('heading', { name: '분석 상세' })).toBeVisible()
  await expect(page.getByText('회귀계수와 HC3 95% 신뢰구간')).toBeVisible()
  await page.getByRole('tab', { name: '모형 비교' }).click()
  await expect(page.getByRole('rowheader', { name: 'OLS', exact: true })).toBeVisible()
  await page.getByLabel('검증 방식').selectOption('random')
  await page.getByRole('tab', { name: '군집과 PCA' }).click()
  await expect(page.getByRole('img', { name: /주성분 분석 산점도/ })).toBeVisible()
  await page.getByRole('tab', { name: '공간 분석' }).click()
  await expect(page.getByText(/Global Moran/)).toBeVisible()
  await page.getByLabel('지도 지역').selectOption('춘천시')
  await expect(page.getByRole('rowheader', { name: '춘천시' })).toBeVisible()
  await page.goto('/#/analysis?region=정선군')
  await expect(page.getByRole('tab', { name: '지역과 프로그램' })).toHaveAttribute('aria-selected', 'true')
  await page.getByLabel('후보 선정 기준').selectOption('strict')
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width)
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: '분석 결과 JSON 다운로드' }).click()
  expect((await pending).suggestedFilename()).toBe('todoc-analysis-v2.json')
})
