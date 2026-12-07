import type { ReactNode } from 'react'

/** 통계 카드: 값이 주인공, 라벨은 보조 */
export default function StatCard({ label, value, unit, foot, accent }: {
  label: ReactNode
  value: ReactNode
  unit?: string
  foot?: ReactNode
  accent?: 'worse' | 'better' | 'neutral'
}) {
  const bar = accent === 'worse' ? 'bg-worse' : accent === 'better' ? 'bg-better' : 'bg-line-strong'
  return (
    <div className="card lift group relative overflow-hidden rounded-[var(--radius-card)] border border-line px-5 py-4">
      <span aria-hidden className={`absolute inset-y-0 left-0 w-[3px] transition-[width] duration-300 group-hover:w-[5px] ${bar}`} />
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <p className="num mt-1.5 text-[28px] font-bold leading-none tracking-tight text-ink">
        {value}
        {unit && <span className="ml-0.5 text-[15px] font-semibold text-ink-2">{unit}</span>}
      </p>
      {foot && <p className="mt-2 text-[12.5px] leading-snug text-muted">{foot}</p>}
    </div>
  )
}
