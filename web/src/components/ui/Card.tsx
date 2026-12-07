import type { HTMLAttributes, ReactNode, Ref } from 'react'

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

export function CardHeader({ title, description, actions, id }: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  id?: string
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-b border-line px-5 py-4 sm:px-6">
      <div className="min-w-0">
        <h2 id={id} className="text-[15px] font-semibold tracking-tight text-ink">{title}</h2>
        {description && <p className="mt-1 max-w-[70ch] text-[13px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions}
    </div>
  )
}
