import regionsRaw from './data/regions.json'
import clustersRaw from './data/clusters.json'
import metaRaw from './data/meta.json'
import regressionRaw from './data/regression.json'
import correlationRaw from './data/correlation.json'
import geoRaw from './data/gangwon.geo.json'
import type { FeatureCollection, Geometry } from 'geojson'

export type Indicator = 'smoking' | 'obesity' | 'hypertension' | 'diabetes'
export const INDICATORS: Indicator[] = ['smoking', 'obesity', 'hypertension', 'diabetes']

export const LABEL: Record<string, string> = {
  smoking: '현재흡연율',
  obesity: '비만율',
  hypertension: '고혈압 진단경험률',
  diabetes: '당뇨병 진단경험률',
  income: '1인당 평균 총급여',
  aged_ratio: '고령인구비율',
  burden: '건강부담지수',
}

export type Program = {
  indicator: Indicator
  priority: number
  reason: string
  title: string
  desc: string
}

export type Region = {
  sido: string
  sigungu: string
  is_gangwon: boolean
  cluster: number
  burden: number
  burden_resid_z: number
  income: number
  aged_ratio?: number
  rank_burden: number
  programs?: Program[]
} & Record<Indicator, number> &
  Record<`${Indicator}_z` | `${Indicator}_pred` | `${Indicator}_resid_z`, number>

export type ClusterProfile = {
  id: number
  n: number
  n_gangwon: number
  mean: Record<string, number>
  z: Record<string, number>
  tags: string[]
  burden: number
  members_gangwon: string[]
}

export type Meta = {
  has_aged_ratio: boolean
  n_regions: number
  national: Record<string, { mean: number; median: number; q25: number; q75: number }>
  gangwon: Record<string, number>
}

export type Regression = Record<
  string,
  { label: string; r2: number; adj_r2: number; n: number; coef: Record<string, { b: number; p: number; se: number }> }
>

export const regions = regionsRaw as unknown as Region[]
export const gangwon = regions.filter((r) => r.is_gangwon)
export const clusters = clustersRaw as unknown as {
  k: number
  features: string[]
  silhouette: Record<string, number>
  profiles: ClusterProfile[]
}
export const meta = metaRaw as unknown as Meta
export const regression = regressionRaw as unknown as Regression
export const correlation = correlationRaw as unknown as {
  vars: string[]
  labels: string[]
  pearson: number[][]
  p: number[][]
}
export const gangwonGeo = geoRaw as unknown as FeatureCollection<Geometry, { code: string; name: string; name_eng: string }>

export const byName = new Map(gangwon.map((r) => [r.sigungu, r]))

/** 군집 이름: 분석 결과의 특징 태그로 자동 생성 (발표 전에 직접 이름 붙여도 됨) */
// 최종 분석(k=4) 결과를 보고 붙인 이름. 분석을 다시 돌려 군집이 바뀌면 이 표를 고치세요.
const CLUSTER_NAME_OVERRIDE: Record<number, string> = {
  0: '고소득 도시형',
  1: '젊은 도시형',
  2: '고령 농촌형',
  3: '건강 취약형',
}

export function clusterName(id: number): string {
  if (CLUSTER_NAME_OVERRIDE[id]) return CLUSTER_NAME_OVERRIDE[id]
  const p = clusters.profiles.find((c) => c.id === id)
  if (!p || p.tags.length === 0) return '전국 평균형'
  if (p.tags.length >= 4 && p.tags.every((t) => t.endsWith('높음') || t.includes('급여'))) {
    return p.z.income < 0 ? '건강지표 전반 취약' : '건강지표 전반 높음'
  }
  if (p.tags.filter((t) => t.endsWith('낮음')).length >= 4) return '고소득·건강양호'
  return p.tags.slice(0, 2).join(', ')
}

// 범주형 팔레트 고정 순서 (색각이상 검증 통과: blue, orange, aqua, yellow). 색만으로 구분하지 않도록 항상 이름을 함께 표시
export const CLUSTER_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2']
