import { describe, expect, it } from 'vitest'
import { INDICATORS, byName, clusterName, clusters, correlation, gangwon, gangwonGeo, meta, regions, regression } from './data'

describe('분석 산출물 데이터 계약', () => {
  it('전국 229개 시군구, 강원 18개', () => {
    expect(regions).toHaveLength(229)
    expect(gangwon).toHaveLength(18)
    expect(meta.n_regions).toBe(regions.length)
  })

  it('모든 지역에 지표·잔차 값이 숫자로 들어 있다', () => {
    for (const r of regions) {
      for (const k of INDICATORS) {
        expect(Number.isFinite(r[k])).toBe(true)
        expect(Number.isFinite(r[`${k}_pred`])).toBe(true)
        expect(Number.isFinite(r[`${k}_resid_z`])).toBe(true)
      }
      expect(Number.isFinite(r.burden_resid_z)).toBe(true)
    }
  })

  it('강원 지도 경계 18개가 분석 결과와 이름으로 모두 매칭된다', () => {
    const names = gangwonGeo.features.map((f) => f.properties.name)
    expect(names).toHaveLength(18)
    for (const n of names) expect(byName.has(n)).toBe(true)
  })

  it('회귀 결과에 지표별 모형과 계수가 있다', () => {
    for (const k of [...INDICATORS, 'burden']) {
      expect(regression[k].coef.log_income).toBeDefined()
      expect(regression[k].n).toBe(229)
    }
    expect(correlation.vars).toContain('income')
  })
})

describe('화면에 고정된 해석 문구가 현재 분석 결과와 맞는지 검사', () => {
  it('ComparePage: 고령인구비율은 4개 지표 모두 p > 0.1', () => {
    expect(meta.has_aged_ratio).toBe(true)
    for (const k of INDICATORS) expect(regression[k].coef.aged_ratio.p).toBeGreaterThan(0.1)
  })

  it('군집 이름 표(k=4)가 군집 특징 태그와 맞다', () => {
    expect(clusters.k).toBe(4)
    const tags = (id: number) => clusters.profiles.find((p) => p.id === id)!.tags
    expect(tags(0)).toEqual(expect.arrayContaining(['1인당 평균 총급여 높음', '고령인구비율 낮음']))
    expect(tags(1)).toContain('고령인구비율 낮음')
    expect(tags(2)).toEqual(expect.arrayContaining(['1인당 평균 총급여 낮음', '고령인구비율 높음']))
    expect(tags(3).filter((t) => t.endsWith('높음'))).toHaveLength(4)
    expect([0, 1, 2, 3].map(clusterName)).toEqual(['고소득 도시형', '젊은 도시형', '고령 농촌형', '건강 취약형'])
  })
})
