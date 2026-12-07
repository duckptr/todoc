import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

const TONE = {
  worse: { tile: 'bg-worse-soft text-worse ring-red-100', chip: 'bg-worse-soft text-worse' },
  better: { tile: 'bg-better-soft text-better ring-blue-100', chip: 'bg-better-soft text-better' },
  brand: { tile: 'bg-brand-50 text-brand-700 ring-brand-100', chip: 'bg-brand-50 text-brand-800' },
  neutral: { tile: 'bg-subtle text-ink-2 ring-line', chip: 'bg-subtle text-ink-2' },
}

/** KPI 타일: 아이콘 + 값(주인공) + 라벨 + 보조 칩 */
export default function StatCard({ label, value, unit, foot, chip, accent = 'neutral', icon: Icon }: {
  label: ReactNode
  value: ReactNode
  unit?: string
  foot?: ReactNode
  chip?: ReactNode
  accent?: keyof typeof TONE
  icon?: LucideIcon
}) {
  const t = TONE[accent]
  return (
    <div className="card lift group relative flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-line p-5">
      <div className="flex items-start justify-between gap-3">
        {Icon && (
          <span className={`icon-tile size-10 ring-1 transition-transform duration-300 group-hover:scale-105 ${t.tile}`}>
            <Icon size={19} aria-hidden />
          </span>
        )}
        {chip && <span className={`num rounded-full px-2.5 py-1 text-[12px] font-bold ${t.chip}`}>{chip}</span>}
      </div>
      <p className="mt-4 text-[13px] font-medium text-muted">{label}</p>
      <p className="num mt-1 text-[30px] font-extrabold leading-none tracking-[-0.02em] text-ink">
        {value}
        {unit && <span className="ml-1 text-[15px] font-semibold text-muted">{unit}</span>}
      </p>
      {foot && <p className="mt-2 text-[12px] leading-snug text-muted">{foot}</p>}
    </div>
  )
}
