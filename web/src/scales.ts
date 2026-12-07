import { scaleLinear } from 'd3-scale'
import { interpolateLab } from 'd3-interpolate'
import { meta } from './data'

/** 발산형 팔레트: 파랑(좋음) ↔ 회색 중립 ↔ 빨강(나쁨). index.css 토큰과 같은 값 */
export const BETTER = '#1b64be'
export const NEUTRAL = '#ececec'
export const WORSE = '#c8363a'
export const GANGWON = '#6a4ce2'
export const CONTEXT = '#a3adb8'

/** 표준화 잔차 범위 (색이 포화되는 지점) */
export const RESID_DOMAIN = 2.5

// 양 팔에 중간 단계를 명시해 파랑 쪽이 보라빛으로 흐려지지 않게 한다 (팔당 단계 수 동일)
const BETTER_MID = '#7fb0e8'
const WORSE_MID = '#eb9a8f'
export const DIVERGING_STOPS = [BETTER, BETTER_MID, NEUTRAL, WORSE_MID, WORSE]

const diverging = (lo: number, mid: number, hi: number) =>
  scaleLinear<string>()
    .domain([lo, (lo + mid) / 2, mid, (mid + hi) / 2, hi])
    .range(DIVERGING_STOPS)
    .interpolate(interpolateLab)
    .clamp(true)

/** 표준화 잔차(예측 대비) 색: 파랑 = 예측보다 좋음, 빨강 = 예측보다 나쁨 */
export const residColor = diverging(-RESID_DOMAIN, 0, RESID_DOMAIN)

/** 지표 원값 색 범위: 전국 중앙값 ± 1.5 IQR */
export function valueDomain(indicator: string): [number, number, number] {
  const n = meta.national[indicator]
  const iqr = n.q75 - n.q25
  return [n.median - 1.5 * iqr, n.median, n.median + 1.5 * iqr]
}

/** 지표 원값 색: 전국 중앙값 기준, 높을수록(나쁠수록) 빨강 */
export function valueColor(indicator: string) {
  const [lo, mid, hi] = valueDomain(indicator)
  return diverging(lo, mid, hi)
}

export const fmt1 = (v: number) => v.toFixed(1)
export const fmt2 = (v: number) => v.toFixed(2)
export const fmtSigned = (v: number) => (v > 0 ? '+' : '') + v.toFixed(1)
export const fmtMoney = (manwon: number) => `${Math.round(manwon).toLocaleString('ko-KR')}만원`
