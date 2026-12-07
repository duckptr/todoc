import type { HTMLAttributes, ReactNode, Ref } from 'react'
import type { LucideIcon } from 'lucide-react'

/**
 * 카드. hover 효과
 *  - lift: 살짝 떠오름 (작은 카드용)
 *  - glow: 그림자만 깊어짐 (지도·표처럼 큰 카드용)
 */
export function Card({ children, className = '', as: Tag = 'section', hover = 'glow', ref, ...rest }: {
  children: ReactNode
  className?: string
  as?: 'section' | 'div' | 'article' | 'aside'
  hover?: 'lift' | 'glow' | 'none'
  ref?: Ref<HTMLElement>
} & HTMLAttributes<HTMLElement>) {
  const fx = hover === 'none' ? '' : hover
  return (
    <Tag ref={ref as Ref<HTMLDivElement>} className={`card ${fx} rounded-[var(--radius-card)] border border-line ${className}`} {...rest}>
      {children}
    </Tag>
  )
}

export function CardHeader({ title, description, actions, id, icon: Icon, border = true }: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  id?: string
  icon?: LucideIcon
  border?: boolean
}) {
  return (
    <div
      className={
        'flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-6 ' + (border ? 'border-b border-line' : '')
      }
    >
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="icon-tile mt-0.5 size-9 shrink-0 bg-brand-50 text-brand-700 ring-1 ring-brand-100">
            <Icon size={18} aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          <h2 id={id} className="text-[16px] font-bold tracking-[-0.01em] text-ink">{title}</h2>
          {description && <p className="mt-0.5 max-w-[70ch] text-[13px] leading-relaxed text-muted">{description}</p>}
        </div>
      </div>
      {actions}
    </div>
  )
}
