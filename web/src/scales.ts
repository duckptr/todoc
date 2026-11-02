import { scaleLinear } from 'd3-scale'
import { meta } from './data'

const BETTER = '#2e6f95'
const NEUTRAL = '#e9e6dd'
const WORSE = '#b5443b'

/** 표준화 잔차(예측 대비) 색: 파랑 = 예측보다 좋음, 빨강 = 예측보다 나쁨 */
export const residColor = scaleLinear<string>()
  .domain([-2.5, 0, 2.5])
  .range([BETTER, NEUTRAL, WORSE])
  .clamp(true)

/** 지표 원값 색: 전국 중앙값 기준, 높을수록(나쁠수록) 빨강 */
export function valueColor(indicator: string) {
  const n = meta.national[indicator]
  const iqr = n.q75 - n.q25
  return scaleLinear<string>()
    .domain([n.median - 1.5 * iqr, n.median, n.median + 1.5 * iqr])
    .range([BETTER, NEUTRAL, WORSE])
    .clamp(true)
}

export const fmt1 = (v: number) => v.toFixed(1)
export const fmtSigned = (v: number) => (v > 0 ? '+' : '') + v.toFixed(1)
export const fmtMoney = (manwon: number) => `${Math.round(manwon).toLocaleString('ko-KR')}만원`
