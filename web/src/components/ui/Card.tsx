import type { HTMLAttributes, ReactNode } from 'react'

export function Card({ children, className = '', as: Tag = 'section', ...rest }: {
  children: ReactNode
  className?: string
  as?: 'section' | 'div' | 'article' | 'aside'
} & HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-card)] ${className}`} {...rest}>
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
