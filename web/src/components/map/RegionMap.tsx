import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Map as MLMap, Marker, setWorkerUrl, type ExpressionSpecification, type LngLatBoundsLike, type StyleSpecification } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'

// 번들러가 파일 이름을 바꾸므로 워커 위치를 직접 알려 준다 (외부 CDN 사용 안 함)
setWorkerUrl(workerUrl)
import { geoArea, geoBounds, geoCentroid } from 'd3-geo'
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

const SLAB = 14000 // 장식용 두께(m), 전 시군 동일 — 값·지형 고도와 무관
const SLAB_HOVER = 19000 // hover·선택 강조 (장식)
const SLAB_SEL = 24000
const PITCH_3D = 58
const BEARING_3D = -16
const EARTH = 40075016.686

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
  area: geoArea(f),
}))
/** 강원 전체가 보이도록 카메라 맞춤 (3D는 약간 확대) */
const NO_PAD = { top: 0, bottom: 0, left: 0, right: 0 }
// 화면 맞춤용 경계선 표본점 (기울어진 3D에서는 경계 상자 맞춤이 부정확하므로 실제 투영 범위로 보정)
const OUTLINE: [number, number][] = gangwonGeo.features.flatMap((f) => {
  const g = f.geometry as { type: string; coordinates: unknown }
  const rings = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as [number, number][][][]
  return rings.flatMap((poly) => poly[0].filter((_, i) => i % 6 === 0))
})

/** 강원 전체가 보이는 영역(padding 제외)에 꽉 차도록 카메라 맞춤 */
type Pad = { top: number; bottom: number; left: number; right: number }
function fitAll(map: MLMap, is3d: boolean, duration: number, padding: Pad) {
  const bearing = is3d ? BEARING_3D : 0
  const pitch = is3d ? PITCH_3D : 0
  map.setPadding(NO_PAD) // 선택 시 지정한 padding 해제
  const cam = map.cameraForBounds(ALL_BOUNDS, { padding, bearing })
  if (!cam) return
  const saved = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() }
  map.jumpTo({ center: cam.center, zoom: cam.zoom, pitch, bearing })
  const { clientWidth: cw, clientHeight: ch } = map.getContainer()
  const W = cw - padding.left - padding.right
  const H = ch - padding.top - padding.bottom
  for (let i = 0; i < 3 && W > 0 && H > 0; i++) {
    const pts = OUTLINE.map((c) => map.project(c))
    const xs = pts.map((q) => q.x)
    const ys = pts.map((q) => q.y)
    const [x1, x2, y1, y2] = [Math.min(...xs), Math.max(...xs), Math.min(...ys) - 36, Math.max(...ys) + 8] // 위쪽은 입체 높이·라벨 여유
    const k = Math.min(W / (x2 - x1), H / (y2 - y1))
    const dx = (x1 + x2) / 2 - (padding.left + W / 2)
    const dy = (y1 + y2) / 2 - (padding.top + H / 2)
    const center = map.unproject([cw / 2 + dx, ch / 2 + dy])
    map.jumpTo({ center, zoom: Math.min(map.getMaxZoom(), map.getZoom() + Math.log2(k) * 0.95) })
  }
  if (duration === 0) return
  const target = { center: map.getCenter(), zoom: map.getZoom(), pitch, bearing }
  map.jumpTo(saved)
  map.easeTo({ ...target, duration })
}

// 라벨 겹침 시 우선순위: 면적이 큰 시군 먼저
const BY_AREA = [...FEATURES].sort((a, b) => b.area - a.area)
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
  const [view, setView] = useState<View>('3d') // 기본 3D
  const [bearing, setBearing] = useState(0)
  const [hover, setHover] = useState<Hover | null>(null)
  const [full, setFull] = useState(false)
  const [labelEls, setLabelEls] = useState<{ name: string; el: HTMLElement }[]>([])
  const prevHover = useRef<string | null>(null)
  const prevSel = useRef<string | null>(null)
  const latest = useRef({ onSelect, onReady })
  latest.current = { onSelect, onReady }
  const markers = useRef(new Map<string, Marker>())
  const firstView = useRef(true)
  // 라벨 배치에 쓰는 최신 상태 (매 프레임 읽음)
  const labelState = useRef({ view: '3d' as View, hover: null as string | null, selected: null as string | null })
  labelState.current = { view, hover: hover?.name ?? null, selected }

  const padding = useMemo(
    // 위: 플로팅 지표 메뉴·2D/3D 버튼, 아래: 범례·안내문, 오른쪽: 확대 버튼 자리
    () => ({ top: 104, left: 48, right: 72 + (occlude?.right ?? 0), bottom: 92 + (occlude?.bottom ?? 0) }),
    [occlude?.right, occlude?.bottom],
  )
  const padRef = useRef(padding)
  padRef.current = padding

  /**
   * 라벨 배치: 3D에서는 입체 윗면 높이만큼 위로 올리고(장식 두께 기준),
   * 겹치면 우선순위(선택 > hover > 면적)가 낮은 라벨을 숨긴다. 숨긴 라벨도 키보드 포커스 시 보인다.
   */
  function placeLabels(map: MLMap) {
    const { view: v, hover: hv, selected: sel } = labelState.current
    const pitch = (map.getPitch() * Math.PI) / 180
    const order = [
      ...FEATURES.filter((f) => f.name === sel),
      ...FEATURES.filter((f) => f.name === hv && f.name !== sel),
      ...BY_AREA.filter((f) => f.name !== sel && f.name !== hv),
    ]
    const placed: { x1: number; y1: number; x2: number; y2: number }[] = []
    for (const f of order) {
      const m = markers.current.get(f.name)
      if (!m) continue
      let lift = 0
      if (v === '3d') {
        const h = f.name === sel ? SLAB_SEL : SLAB // hover 시 라벨은 움직이지 않음(커서 이탈 방지)
        const ppm = (512 * 2 ** map.getZoom()) / (EARTH * Math.cos((f.center[1] * Math.PI) / 180))
        lift = h * ppm * Math.sin(pitch)
      }
      m.setOffset([0, -lift])
      const el = m.getElement()
      const btn = el.firstElementChild as HTMLElement | null
      const p = map.project(f.center)
      // 화면상 크기(선택 라벨의 확대 transform 포함) + 여백
      const br = btn?.getBoundingClientRect()
      const w = (br?.width || 40) / 2 + 1
      const hh = (br?.height || 16) / 2 + 1
      const r = { x1: p.x - w, y1: p.y - lift - hh, x2: p.x + w, y2: p.y - lift + hh }
      const hit = placed.some((q) => r.x1 < q.x2 && r.x2 > q.x1 && r.y1 < q.y2 && r.y2 > q.y1)
      el.dataset.hidden = hit ? 'true' : 'false'
      if (!hit) placed.push(r)
    }
  }

  // ── 지도 생성 (한 번)
  useEffect(() => {
    if (!box.current) return
    const map = new MLMap({
      container: box.current,
      style: STYLE,
      bounds: ALL_BOUNDS as LngLatBoundsLike,
      fitBoundsOptions: { padding: { top: 60, bottom: 30, left: 40, right: 40 } },
      pitch: PITCH_3D,
      bearing: BEARING_3D,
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
        paint: { 'fill-color': '#0b1f1a', 'fill-opacity': 0.1, 'fill-translate': [4, 9], 'fill-translate-anchor': 'viewport' },
      })
      map.addLayer({
        id: 'fill',
        type: 'fill',
        source: 'regions',
        layout: { visibility: 'none' },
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
        layout: { visibility: 'none' },
        paint: { 'line-color': '#ffffff', 'line-width': 1.4 },
      })
      map.addLayer({
        id: 'hover-line',
        type: 'line',
        source: 'regions',
        layout: { visibility: 'none' },
        paint: { 'line-color': '#0b1f1a', 'line-opacity': ['case', isOn('hover'), 0.6, 0], 'line-width': 2 },
      })
      map.addLayer({
        id: 'sel-line',
        type: 'line',
        source: 'regions',
        layout: { visibility: 'none' },
        paint: { 'line-color': '#0b1f1a', 'line-opacity': ['case', isOn('sel'), 1, 0], 'line-width': 3 },
      })
      // 북서쪽 위에서 비추는 은은한 조명: 윗면은 밝고 남·동쪽 측면은 어둡게
      map.setLight({ anchor: 'viewport', color: '#ffffff', intensity: 0.5, position: [1.5, 195, 42] })

      // 지역명 라벨: 글꼴 서버 없이 HTML로 (Pretendard, 키보드 포커스 가능)
      const els = FEATURES.map((f) => {
        const el = document.createElement('div')
        markers.current.set(f.name, new Marker({ element: el, anchor: 'center' }).setLngLat(f.center).addTo(map))
        return { name: f.name, el }
      })
      setLabelEls(els)
      fitAll(map, true, 0, padRef.current) // 첫 화면: 3D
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
    map.on('move', () => placeLabels(map))
    map.on('idle', () => placeLabels(map))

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
      map.setPadding(NO_PAD)
      const cam = map.cameraForBounds(f.bounds, { padding, maxZoom: 9.2 })
      if (cam) {
        // 중심은 지역 중심점, 가려진 영역은 padding으로 제외 (기울어진 3D에서도 보이는 영역 가운데로)
        const zoom = Math.min(cam.zoom ?? 8, Math.max(map.getZoom(), 8.2))
        const target = { center: f.center, zoom, padding, pitch: map.getPitch(), bearing: map.getBearing() }
        if (reduceMotion()) map.jumpTo(target)
        else map.flyTo({ ...target, duration: 1100, curve: 1.3, essential: false })
      }
    } else if (prevSel.current) {
      fitAll(map, labelState.current.view === '3d', reduceMotion() ? 0 : 800, padding)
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
    if (firstView.current) {
      firstView.current = false // 처음에는 생성 시 카메라(3D) 그대로
    } else {
      const d = reduceMotion() ? 0 : 900
      if (labelState.current.selected) map.easeTo({ pitch: is3d ? PITCH_3D : 0, bearing: is3d ? BEARING_3D : 0, duration: d })
      else fitAll(map, is3d, d, padRef.current)
    }
    placeLabels(map)
  }, [view, ready])

  // hover·선택이 바뀌면 라벨 높이·우선순위 다시 계산
  useEffect(() => {
    if (ready && mapRef.current) placeLabels(mapRef.current)
  }, [hover?.name, selected, ready])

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
    fitAll(map, view === '3d', reduceMotion() ? 0 : 900, padding)
  }
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void (wrap.current?.parentElement ?? wrap.current)?.requestFullscreen?.() // 플로팅 지표 메뉴·범례 포함
  }

  // 라벨에서 hover: 라벨 위치에 툴팁
  const hoverAtLabel = (name: string) => {
    const map = mapRef.current
    const el = markers.current.get(name)?.getElement()
    const box0 = wrap.current?.getBoundingClientRect()
    if (!map || !el || !box0) return
    const r = el.getBoundingClientRect()
    setHover({ name, x: r.left + r.width / 2 - box0.left, y: r.top + r.height / 2 - box0.top })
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
