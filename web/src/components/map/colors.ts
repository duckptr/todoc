import { byName, gangwonGeo, LABEL, type Indicator } from '../../data'
import { RESID_DOMAIN, fmt1, fmtSigned, residColor, valueColor, valueDomain } from '../../scales'

export type MapMode = 'resid' | Indicator

/** 지역 값 (분석 결과 그대로). 없으면 null */
export function valueOf(mode: MapMode, name: string): number | null {
  const r = byName.get(name)
  if (!r) return null
  return mode === 'resid' ? r.burden_resid_z : r[mode]
}

/** 지역 색: SVG 지도와 같은 척도(scales.ts)를 쓴다 */
export function fillOf(mode: MapMode, name: string): string {
  const v = valueOf(mode, name)
  if (v == null) return '#d6dbe0'
  return mode === 'resid' ? residColor(v) : valueColor(mode)(v)
}

export function formatValue(mode: MapMode, v: number) {
  return mode === 'resid' ? fmtSigned(v) : `${fmt1(v)}%`
}

export function describe(mode: MapMode, name: string) {
  const v = valueOf(mode, name)
  if (v == null) return name
  return mode === 'resid' ? `${name}, 예측 대비 ${fmtSigned(v)}` : `${name}, ${LABEL[mode]} ${fmt1(v)}%`
}

export function modeTitle(mode: MapMode) {
  return mode === 'resid' ? '예측 대비 건강부담' : LABEL[mode]
}

/** MapLibre 'match' 식: 지역 이름 → 색 */
export function colorExpression(mode: MapMode) {
  const pairs = gangwonGeo.features.flatMap((f) => [f.properties.name, fillOf(mode, f.properties.name)])
  return ['match', ['get', 'name'], ...pairs, '#d6dbe0']
}

export function legendFor(mode: MapMode) {
  return mode === 'resid'
    ? {
        ticks: [`−${RESID_DOMAIN}`, '0', `+${RESID_DOMAIN}`] as [string, string, string],
        left: '예측보다 좋음',
        right: '예측보다 나쁨',
        unit: '(표준편차)',
      }
    : {
        ticks: valueDomain(mode).map((v) => `${fmt1(v)}%`) as [string, string, string],
        left: '전국 대비 낮음',
        right: '전국 대비 높음',
        unit: '전국 중앙값',
      }
}
