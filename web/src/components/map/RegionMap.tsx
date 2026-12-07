import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Map as MLMap, Marker, setWorkerUrl, type ExpressionSpecification, type LngLatBoundsLike, type StyleSpecification } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'

// 번들러가 파일 이름을 바꾸므로 워커 위치를 직접 알려 준다 (외부 CDN 사용 안 함)
setWorkerUrl(workerUrl)
import { geoBounds, geoCentroid } from 'd3-geo'
import { Box, Compass, Expand, Map as MapIcon, Minus, Plus, RotateCcw, Shrink } from 'lucide-react'
import { gangwonGeo } from '../../data'
import { colorExpression, describe, formatValue, modeTitle, valueOf, type MapMode } from './colors'

/**
 * MapLibre GL(WebGL) 강원 시군 지도.
 * - 배경 지도 타일·외부 API·API 키 없이 저장소의 GeoJSON만 그린다.
 * - 색은 분석 결과(scales.ts 척도)를 그대로 쓴다.
 * - 3D 두께는 모든 시군에 같은 값을 주는 장식이다. 값이나 지형 고도를 뜻하지 않는다.
 *   (hover·선택한 시군만 강조를 위해 조금 더 올린다)
 */

const SLAB = 9000 // 장식용 두께(m), 전 시군 동일
const SLAB_HOVER = 15000
const SLAB_SEL = 19000
const PITCH_3D = 52
const BEARING_3D = -12

type View = '2d' | '3d'
type Hover = { name: string; x: number; y: number }

export type RegionMapProps = {
  mode: MapMode
  selected: string | null
  onSelect: (name: string) => void
  /** 상세 패널이 가리는 영역 (px) — 선택 지역을 보이는 곳에 맞추기 위해 */
  occlude?: { right?: number; bottom?: number }
  onReady?: () => void
}

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// 시군별 경계 상자·중심점 (geo 좌표)
const FEATURES = gangwonGeo.features.map((f) => ({
  code: f.properties.code,
  name: f.properties.name,
  bounds: geoBounds(f) as [[number, number], [number, number]],
  center: geoCentroid(f) as [number, number],
}))
const ALL_BOUNDS = geoBounds(gangwonGeo) as [[number, number], [number, number]]
const codeOf = new Map(FEATURES.map((f) => [f.name, f.code]))

const STYLE: StyleSpecification = {
  version: 8,
  sources: {
    regions: { type: 'geojson', data: gangwonGeo as never, promoteId: 'code' },
  },
  layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#f3f7f5' } }],
}

export default function RegionMap({ mode, selected, onSelect, occlude, onReady }: RegionMapProps) {
  const wrap = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MLMap | null>(null)
  const [ready, setReady] = useState(false)
  const [view, setView] = useState<View>('2d')
  const [bearing, setBearing] = useState(0)
  const [hover, setHover] = useState<Hover | null>(null)
  const [full, setFull] = useState(false)
  const [labelEls, setLabelEls] = useState<{ name: string; el: HTMLElement }[]>([])
  const prevHover = useRef<string | null>(null)
  const prevSel = useRef<string | null>(null)
  const latest = useRef({ onSelect, onReady })
  latest.current = { onSelect, onReady }

  const padding = useMemo(
    () => ({ top: 70, left: 40, right: 40 + (occlude?.right ?? 0), bottom: 60 + (occlude?.bottom ?? 0) }),
    [occlude?.right, occlude?.bottom],
  )

  // ── 지도 생성 (한 번)
  useEffect(() => {
    if (!box.current) return
    const map = new MLMap({
      container: box.current,
      style: STYLE,
      bounds: ALL_BOUNDS as LngLatBoundsLike,
      fitBoundsOptions: { padding: 50 },
      attributionControl: false,
      maxPitch: 70,
      minZoom: 5.5,
      maxZoom: 11,
      dragRotate: true,
      canvasContextAttributes: { antialias: true, preserveDrawingBuffer: true },
    })
    mapRef.current = map
    map.getCanvas().setAttribute('aria-label', '강원 시군 지도 캔버스. 방향키로 이동, +와 −로 확대·축소, Shift+방향키로 회전·기울기')

    map.on('load', () => {
      const color = colorExpression('resid') as ExpressionSpecification
      const isOn = (k: string) => ['boolean', ['feature-state', k], false] as ExpressionSpecification
      map.addLayer({
        id: 'shadow',
        type: 'fill',
        source: 'regions',
        paint: { 'fill-color': '#0b1f1a', 'fill-opacity': 0.13, 'fill-translate': [3, 7], 'fill-translate-anchor': 'viewport' },
      })
      map.addLayer({
        id: 'fill',
        type: 'fill',
        source: 'regions',
        paint: {
          'fill-color': color,
          'fill-color-transition': { duration: 450 },
          'fill-opacity': ['case', isOn('dim'), 0.55, 1],
          'fill-opacity-transition': { duration: 200 },
        },
      })
      map.addLayer({
        id: 'extrude',
        type: 'fill-extrusion',
        source: 'regions',
        layout: { visibility: 'none' },
        paint: {
          'fill-extrusion-color': color,
          'fill-extrusion-color-transition': { duration: 450 },
          'fill-extrusion-height': ['case', isOn('sel'), SLAB_SEL, isOn('hover'), SLAB_HOVER, SLAB],
          'fill-extrusion-height-transition': { duration: 260 },
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': 0.97,
          'fill-extrusion-vertical-gradient': true,
        },
      })
      map.addLayer({
        id: 'borders',
        type: 'line',
        source: 'regions',
        paint: { 'line-color': '#ffffff', 'line-width': 1.4 },
      })
      map.addLayer({
        id: 'hover-line',
        type: 'line',
        source: 'regions',
        paint: { 'line-color': '#0b1f1a', 'line-opacity': ['case', isOn('hover'), 0.6, 0], 'line-width': 2 },
      })
      map.addLayer({
        id: 'sel-line',
        type: 'line',
        source: 'regions',
        paint: { 'line-color': '#0b1f1a', 'line-opacity': ['case', isOn('sel'), 1, 0], 'line-width': 3 },
      })
      // 은은한 측면 조명
      map.setLight({ anchor: 'viewport', color: '#ffffff', intensity: 0.42, position: [1.4, 200, 35] })

      // 지역명 라벨: 글꼴 서버 없이 HTML로 (Pretendard, 키보드 포커스 가능)
      const els = FEATURES.map((f) => {
        const el = document.createElement('div')
        new Marker({ element: el, anchor: 'center' }).setLngLat(f.center).addTo(map)
        return { name: f.name, el }
      })
      setLabelEls(els)
      setReady(true)
      latest.current.onReady?.()
    })

    const pick = (e: { features?: { properties: Record<string, unknown> }[] }) => e.features?.[0]?.properties?.name as string | undefined
    for (const layer of ['fill', 'extrude'] as const) {
      map.on('mousemove', layer, (e) => {
        const name = pick(e)
        if (!name) return
        map.getCanvas().style.cursor = 'pointer'
        setHover({ name, x: e.point.x, y: e.point.y })
      })
      map.on('mouseleave', layer, () => {
        map.getCanvas().style.cursor = ''
        setHover(null)
      })
      map.on('click', layer, (e) => {
        const name = pick(e)
        if (name) latest.current.onSelect(name)
      })
    }
    map.on('rotate', () => setBearing(map.getBearing()))

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  // ── 지표 색
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const color = colorExpression(mode) as ExpressionSpecification
    map.setPaintProperty('fill', 'fill-color', color)
    map.setPaintProperty('extrude', 'fill-extrusion-color', color)
  }, [mode, ready])

  // ── hover 상태 (feature-state)
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const name = hover?.name ?? null
    if (prevHover.current === name) return
    const prev = prevHover.current ? codeOf.get(prevHover.current) : undefined
    if (prev) map.setFeatureState({ source: 'regions', id: prev }, { hover: false })
    const cur = name ? codeOf.get(name) : undefined
    if (cur) map.setFeatureState({ source: 'regions', id: cur }, { hover: true })
    for (const f of FEATURES) map.setFeatureState({ source: 'regions', id: f.code }, { dim: !!name && f.name !== name })
    prevHover.current = name
  }, [hover?.name, ready])

  // ── 선택: 강조 + 카메라 이동(Fly-to)
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const prev = prevSel.current ? codeOf.get(prevSel.current) : undefined
    if (prev) map.setFeatureState({ source: 'regions', id: prev }, { sel: false })
    const f = FEATURES.find((x) => x.name === selected)
    if (f) {
      map.setFeatureState({ source: 'regions', id: f.code }, { sel: true })
      const cam = map.cameraForBounds(f.bounds, { padding, maxZoom: 9.2 })
      if (cam) {
        const target = { ...cam, zoom: Math.min(cam.zoom ?? 8, Math.max(map.getZoom(), 8.2)), pitch: map.getPitch(), bearing: map.getBearing() }
        if (reduceMotion()) map.jumpTo(target)
        else map.flyTo({ ...target, duration: 1100, curve: 1.3, essential: false })
      }
    } else if (prevSel.current) {
      map.fitBounds(ALL_BOUNDS, { padding, duration: reduceMotion() ? 0 : 800, pitch: map.getPitch(), bearing: map.getBearing() })
    }
    prevSel.current = selected
  }, [selected, ready, padding])

  // ── 2D / 3D
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const is3d = view === '3d'
    map.setLayoutProperty('extrude', 'visibility', is3d ? 'visible' : 'none')
    for (const id of ['fill', 'borders', 'hover-line', 'sel-line']) map.setLayoutProperty(id, 'visibility', is3d ? 'none' : 'visible')
    const d = reduceMotion() ? 0 : 900
    map.easeTo({ pitch: is3d ? PITCH_3D : 0, bearing: is3d ? BEARING_3D : 0, duration: d })
  }, [view, ready])

  // ── 전체 화면
  useEffect(() => {
    const on = () => {
      setFull(!!document.fullscreenElement && document.fullscreenElement === wrap.current?.parentElement)
      requestAnimationFrame(() => mapRef.current?.resize())
    }
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  const reset = () => {
    const map = mapRef.current
    if (!map) return
    const is3d = view === '3d'
    map.fitBounds(ALL_BOUNDS, {
      padding,
      pitch: is3d ? PITCH_3D : 0,
      bearing: is3d ? BEARING_3D : 0,
      duration: reduceMotion() ? 0 : 900,
    })
  }
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void (wrap.current?.parentElement ?? wrap.current)?.requestFullscreen?.() // 플로팅 지표 메뉴·범례 포함
  }

  // 라벨에서 hover: 라벨 위치에 툴팁
  const hoverAtLabel = (name: string) => {
    const map = mapRef.current
    const f = FEATURES.find((x) => x.name === name)
    if (!map || !f) return
    const p = map.project(f.center)
    setHover({ name, x: p.x, y: p.y })
  }

  const hv = hover ? valueOf(mode, hover.name) : null
  const btn =
    'flex size-9 items-center justify-center text-ink-2 transition-colors duration-150 hover:bg-brand-50 hover:text-brand-800 active:scale-95 disabled:opacity-40'

  return (
    <div ref={wrap} className="relative h-full w-full overflow-hidden bg-[#f3f7f5]" data-map-ready={ready} data-map-view={view}>
      {/* maplibre CSS가 .maplibregl-map 을 position:relative 로 덮어쓰므로 인라인으로 고정 */}
      <div ref={box} style={{ position: 'absolute', inset: 0 }} />

      {/* 지역명 라벨 (키보드 선택 가능) */}
      {labelEls.map(({ name, el }) =>
        createPortal(
          <button
            type="button"
            aria-label={name}
            aria-description={describe(mode, name)}
            aria-pressed={selected === name}
            onClick={() => onSelect(name)}
            onMouseEnter={() => hoverAtLabel(name)}
            onMouseLeave={() => setHover(null)}
            onFocus={(e) => e.currentTarget.matches(':focus-visible') && hoverAtLabel(name)}
            onBlur={() => setHover(null)}
            className={
              'map-label rounded-md px-1.5 py-0.5 text-[12px] leading-none font-semibold whitespace-nowrap transition-[transform,background-color,color,box-shadow] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ' +
              (selected === name
                ? 'bg-ink text-white shadow-[0_4px_10px_-2px_rgb(11_31_26/0.45)]'
                : hover?.name === name
                  ? '-translate-y-1 bg-white text-ink shadow-[0_4px_12px_-4px_rgb(11_31_26/0.4)]'
                  : 'text-ink [text-shadow:0_0_3px_#fff,0_0_3px_#fff,0_0_6px_#fff]')
            }
            style={{ transform: view === '3d' ? 'translateY(-10px)' : undefined }}
          >
            {name}
          </button>,
          el,
          name,
        ),
      )}

      {/* 컨트롤 */}
      <div className="absolute right-3 top-3 z-10 flex flex-col items-end gap-2">
        <div className="glass flex rounded-xl p-1 text-[12px] font-bold" role="group" aria-label="지도 보기 방식">
          {(['2d', '3d'] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              aria-label={v === '3d' ? '3D 지도로 전환' : '2D 지도로 전환'}
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={
                'flex h-7 items-center gap-1 rounded-lg px-2.5 transition-colors duration-200 ' +
                (view === v ? 'bg-brand-600 text-white shadow-[0_4px_10px_-4px_rgb(4_120_87/0.7)]' : 'text-ink-2 hover:bg-white')
              }
            >
              {v === '3d' ? <Box size={13} aria-hidden /> : <MapIcon size={13} aria-hidden />}
              {v.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="glass flex w-9 flex-col overflow-hidden rounded-xl divide-y divide-line">
          <button type="button" className={btn} aria-label="확대" onClick={() => mapRef.current?.zoomIn()}>
            <Plus size={17} aria-hidden />
          </button>
          <button type="button" className={btn} aria-label="축소" onClick={() => mapRef.current?.zoomOut()}>
            <Minus size={17} aria-hidden />
          </button>
          <button
            type="button"
            className={btn}
            aria-label="북쪽으로 회전 초기화"
            onClick={() => mapRef.current?.easeTo({ bearing: 0, duration: reduceMotion() ? 0 : 500 })}
          >
            <Compass size={17} aria-hidden style={{ transform: `rotate(${-bearing - 45}deg)` }} className="transition-transform" />
          </button>
        </div>
        <div className="glass flex w-9 flex-col overflow-hidden rounded-xl divide-y divide-line">
          <button type="button" className={btn} aria-label="초기 위치로" onClick={reset}>
            <RotateCcw size={16} aria-hidden />
          </button>
          <button type="button" className={btn} aria-label={full ? '전체 화면 끝내기' : '전체 화면'} onClick={toggleFull}>
            {full ? <Shrink size={16} aria-hidden /> : <Expand size={16} aria-hidden />}
          </button>
        </div>
      </div>

      {/* 출처 */}
      <p className="pointer-events-none absolute bottom-2 right-3 z-10 text-[10.5px] text-muted/90">
        경계: southkorea-maps (KOSTAT 2013) · MapLibre GL
      </p>

      {/* 툴팁 */}
      {hover && hv != null && (
        <div
          key={hover.name}
          data-map-tooltip
          className="pointer-events-none absolute z-20 animate-pop-in rounded-xl border border-line bg-surface/95 px-3.5 py-2.5 shadow-[var(--shadow-pop)] backdrop-blur"
          style={{ left: hover.x + 14, top: hover.y + 14 }}
          aria-hidden
        >
          <p className="num text-[15px] font-bold text-ink">{formatValue(mode, hv)}</p>
          <p className="text-[12px] text-muted">
            {hover.name} · {modeTitle(mode)}
          </p>
        </div>
      )}

      {!ready && (
        <div className="absolute inset-0 z-20 flex items-center justify-center text-[13px] text-muted" aria-hidden>
          지도를 그리는 중…
        </div>
      )}

      {view === '3d' && (
        <p className="glass absolute bottom-8 right-3 z-10 max-w-[230px] rounded-lg px-3 py-2 text-[11px] leading-snug text-ink-2">
          입체 두께는 모든 시군이 같은 <strong className="font-semibold">장식 효과</strong>이며 값이나 지형 고도와 무관합니다. 우클릭
          또는 Ctrl+드래그로 회전·기울기를 조절합니다.
        </p>
      )}
    </div>
  )
}
