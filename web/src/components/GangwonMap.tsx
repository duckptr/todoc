import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { geoMercator, geoPath } from 'd3-geo'
import { gangwonGeo, byName, LABEL, type Indicator } from '../data'
import { fmt1, fmtSigned, residColor, valueColor } from '../scales'

export type MapMode = 'resid' | Indicator

const W = 640
const H = 560

type Props = {
  mode: MapMode
  selected: string | null
  onSelect: (name: string) => void
}

export default function GangwonMap({ mode, selected, onSelect }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<{ name: string; x: number; y: number } | null>(null)

  const { path, features } = useMemo(() => {
    const projection = geoMercator().fitExtent(
      [
        [8, 8],
        [W - 8, H - 8],
      ],
      gangwonGeo,
    )
    return { path: geoPath(projection), features: gangwonGeo.features }
  }, [])

  const color = useMemo(() => (mode === 'resid' ? residColor : valueColor(mode)), [mode])
  const valueOf = (name: string) => {
    const r = byName.get(name)
    if (!r) return null
    return mode === 'resid' ? r.burden_resid_z : r[mode]
  }
  const describe = (name: string) => {
    const v = valueOf(name)
    if (v == null) return name
    return mode === 'resid' ? `${name}, 예측 대비 ${fmtSigned(v)}` : `${name}, ${LABEL[mode]} ${fmt1(v)}%`
  }

  const move = (name: string, e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return // 터치에서는 툴팁이 남지 않도록 마우스에서만 표시
    const box = wrap.current?.getBoundingClientRect()
    if (box) setHover({ name, x: e.clientX - box.left, y: e.clientY - box.top })
  }

  const hv = hover ? valueOf(hover.name) : null

  return (
    <div ref={wrap} className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="group"
        aria-label="강원특별자치도 18개 시군 지도. 지역을 선택하면 상세 정보가 표시됩니다"
        className="block h-auto w-full"
      >
        {features.map((f) => {
          const name = f.properties.name
          const v = valueOf(name)
          const isSel = selected === name
          return (
            <path
              key={f.properties.code}
              d={path(f) ?? undefined}
              fill={v == null ? '#d6dbe0' : color(v)}
              stroke="#ffffff"
              strokeWidth={1.4}
              strokeLinejoin="round"
              className="cursor-pointer outline-none transition-[filter] duration-150 hover:brightness-[0.94] focus-visible:brightness-[0.9]"
              tabIndex={0}
              role="button"
              aria-label={name}
              aria-description={describe(name)}
              aria-pressed={isSel}
              onClick={() => onSelect(name)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelect(name)
                }
              }}
              onPointerMove={(e) => move(name, e)}
              onPointerLeave={() => setHover(null)}
            />
          )
        })}
        {/* 선택 외곽선은 맨 위에 다시 그려 이웃 경계에 가려지지 않게 */}
        {features
          .filter((f) => f.properties.name === selected)
          .map((f) => (
            <path key="sel" d={path(f) ?? undefined} fill="none" stroke="#0f1d2b" strokeWidth={2.6} pointerEvents="none" />
          ))}
        {features.map((f) => {
          const [x, y] = path.centroid(f)
          return (
            <text
              key={f.properties.code + 't'}
              x={x}
              y={y}
              textAnchor="middle"
              dy="0.35em"
              pointerEvents="none"
              className="fill-ink text-[12px] font-semibold"
              style={{ paintOrder: 'stroke', stroke: 'rgba(255,255,255,0.9)', strokeWidth: 3, strokeLinejoin: 'round' }}
            >
              {f.properties.name}
            </text>
          )
        })}
      </svg>

      {hover && hv != null && (
        <div
          className="pointer-events-none absolute z-10 rounded-lg border border-line bg-surface px-3 py-2 shadow-lg"
          style={{ left: hover.x + 14, top: hover.y + 14 }}
          aria-hidden
        >
          <p className="num text-[15px] font-bold text-ink">{mode === 'resid' ? fmtSigned(hv) : `${fmt1(hv)}%`}</p>
          <p className="text-[12px] text-muted">
            {hover.name} · {mode === 'resid' ? '예측 대비 건강부담' : LABEL[mode]}
          </p>
        </div>
      )}
    </div>
  )
}
