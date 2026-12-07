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

type Hover = { name: string; x: number; y: number; via: 'mouse' | 'focus' }

export default function GangwonMap({ mode, selected, onSelect }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const [hover, setHover] = useState<Hover | null>(null)

  const { path, features } = useMemo(() => {
    const projection = geoMercator().fitExtent(
      [
        [10, 12],
        [W - 10, H - 8],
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
  const fillOf = (name: string) => {
    const v = valueOf(name)
    return v == null ? '#d6dbe0' : color(v)
  }

  const move = (name: string, e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return // 터치에서는 툴팁·강조가 남지 않도록 마우스에서만
    const box = wrap.current?.getBoundingClientRect()
    if (box) setHover({ name, x: e.clientX - box.left, y: e.clientY - box.top, via: 'mouse' })
  }

  // 키보드 포커스: 지역 중심점 위치에 툴팁
  const focus = (name: string, centroid: [number, number]) => {
    const s = svg.current?.getBoundingClientRect()
    const box = wrap.current?.getBoundingClientRect()
    if (!s || !box) return
    const k = s.width / W
    setHover({ name, x: s.left - box.left + centroid[0] * k, y: s.top - box.top + centroid[1] * k, via: 'focus' })
  }

  const hv = hover ? valueOf(hover.name) : null
  const hoveredFeature = hover ? features.find((f) => f.properties.name === hover.name) : undefined
  const selectedFeature = selected ? features.find((f) => f.properties.name === selected) : undefined

  return (
    <div ref={wrap} className="relative">
      <svg
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        role="group"
        aria-label="강원특별자치도 18개 시군 지도. 지역을 선택하면 상세 정보가 표시됩니다"
        className={'block h-auto w-full overflow-visible ' + (hover ? 'map-dim' : '')}
      >
        {/* 2.5D: 지도 전체가 바탕 위에 떠 있도록 부드러운 그림자 */}
        <g style={{ filter: 'drop-shadow(0 14px 18px rgb(11 31 26 / 0.12)) drop-shadow(0 2px 3px rgb(11 31 26 / 0.08))' }}>
        {features.map((f) => {
          const name = f.properties.name
          const isSel = selected === name
          const centroid = path.centroid(f) as [number, number]
          return (
            <path
              key={f.properties.code}
              d={path(f) ?? undefined}
              style={{ fill: fillOf(name) }}
              stroke="#ffffff"
              strokeWidth={1.4}
              strokeLinejoin="round"
              className="region cursor-pointer outline-none"
              data-hover={hover?.name === name || isSel}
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
              onPointerLeave={() => setHover((h) => (h?.via === 'mouse' ? null : h))}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && focus(name, centroid)}
              onBlur={() => setHover((h) => (h?.via === 'focus' ? null : h))}
            />
          )
        })}
        </g>

        {/* 올린 지역: 같은 모양을 위에 다시 그려 그림자와 함께 살짝 띄운다 */}
        {hoveredFeature && (
          <path
            key={'lift-' + hoveredFeature.properties.code}
            d={path(hoveredFeature) ?? undefined}
            style={{ fill: fillOf(hoveredFeature.properties.name) }}
            stroke="#0b1f1a"
            strokeOpacity={0.55}
            strokeWidth={1.6}
            strokeLinejoin="round"
            className="region-lift"
            pointerEvents="none"
            aria-hidden
          />
        )}

        {/* 선택 외곽선: 바뀔 때마다 테두리가 그려지듯 나타난다 */}
        {selectedFeature && (
          <path
            key={'sel-' + selectedFeature.properties.code}
            d={path(selectedFeature) ?? undefined}
            pathLength={1}
            fill="none"
            stroke="#0b1f1a"
            strokeWidth={2.6}
            strokeLinejoin="round"
            className="region-outline"
            pointerEvents="none"
            aria-hidden
          />
        )}

        {features.map((f) => {
          const [x, y] = path.centroid(f)
          const active = hover?.name === f.properties.name
          return (
            <text
              key={f.properties.code + 't'}
              x={x}
              y={y - (active ? 3 : 0)}
              textAnchor="middle"
              dy="0.35em"
              pointerEvents="none"
              className={'fill-ink text-[12px] ' + (active ? 'font-bold' : 'font-semibold')}
              style={{ paintOrder: 'stroke', stroke: 'rgba(255,255,255,0.9)', strokeWidth: 3, strokeLinejoin: 'round' }}
            >
              {f.properties.name}
            </text>
          )
        })}
      </svg>

      {hover && hv != null && (
        <div
          key={hover.name}
          className="pointer-events-none absolute z-10 animate-pop-in rounded-xl border border-line bg-surface/95 px-3.5 py-2.5 backdrop-blur shadow-[var(--shadow-pop)]"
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
