import type { ReactNode } from 'react'

export default function PageHeader({ eyebrow, title, description, aside }: {
  eyebrow: string
  title: ReactNode
  description?: ReactNode
  aside?: ReactNode
}) {
  return (
    <header className="flex flex-col gap-6 pb-8 pt-8 sm:pt-10 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <p className="text-[13px] font-semibold text-accent">{eyebrow}</p>
        <h1 className="mt-2 text-[26px] font-bold leading-snug tracking-[-0.02em] text-ink sm:text-[32px]">{title}</h1>
        {description && <p className="mt-3 max-w-[68ch] text-[15px] leading-relaxed text-muted">{description}</p>}
      </div>
      {aside}
    </header>
  )
}
