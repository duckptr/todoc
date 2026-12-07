import { Component, lazy, Suspense, type ReactNode } from 'react'
import GangwonMap from '../GangwonMap'
import type { RegionMapProps } from './RegionMap'

// WebGL 지도는 용량이 커서 필요할 때만 불러온다
const RegionMap = lazy(() => import('./RegionMap'))

function webglAvailable() {
  if (typeof window === 'undefined') return false
  if (new URLSearchParams(window.location.search).get('map') === 'svg') return false // 대체 지도 확인용
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/** WebGL이 되면 MapLibre 지도, 안 되면(또는 오류 시) 기존 SVG 지도 */
export default function MapStage(props: RegionMapProps) {
  const svg = (
    <div className="canvas-dots flex h-full w-full items-center justify-center p-4 sm:p-8" data-map-fallback="svg">
      <div className="h-full max-h-full w-full max-w-[640px] [&_svg]:max-h-full">
        <GangwonMap mode={props.mode} selected={props.selected} onSelect={props.onSelect} />
      </div>
    </div>
  )
  if (!webglAvailable()) return svg
  return (
    <Fallback fallback={svg}>
      <Suspense fallback={<div className="flex h-full items-center justify-center text-[13px] text-muted">지도를 불러오는 중…</div>}>
        <RegionMap {...props} />
      </Suspense>
    </Fallback>
  )
}
