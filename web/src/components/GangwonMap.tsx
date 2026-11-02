import { useMemo } from 'react'
import { geoMercator, geoPath } from 'd3-geo'
import { gangwonGeo, byName, type Indicator } from '../data'
import { residColor, valueColor } from '../scales'

export type MapMode = 'resid' | Indicator

const W = 640
const H = 560

type Props = {
  mode: MapMode
  selected: string | null
  onSelect: (name: string) => void
}

export default function GangwonMap({ mode, selected, onSelect }: Props) {
  const { path, features } = useMemo(() => {
    const projection = geoMercator().fitSize([W, H], gangwonGeo)
    return { path: geoPath(projection), features: gangwonGeo.features }
  }, [])

  const color = mode === 'resid' ? null : valueColor(mode)

  return (
    <div className="map">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="강원특별자치도 18개 시군 지도">
        {features.map((f) => {
          const r = byName.get(f.properties.name)
          const fill = !r ? '#ccc' : mode === 'resid' ? residColor(r.burden_resid_z) : color!(r[mode])
          return (
            <path
              key={f.properties.code}
              d={path(f) ?? undefined}
              fill={fill}
              className={'region' + (selected === f.properties.name ? ' selected' : '')}
              tabIndex={0}
              role="button"
              aria-label={f.properties.name}
              onClick={() => onSelect(f.properties.name)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(f.properties.name)}
            />
          )
        })}
        {features.map((f) => {
          const [x, y] = path.centroid(f)
          return (
            <text key={f.properties.code + 't'} x={x} y={y} textAnchor="middle" dy="0.35em">
              {f.properties.name}
            </text>
          )
        })}
      </svg>
    </div>
  )
}
