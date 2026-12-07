import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export default function PageHeader({ eyebrow, title, description, aside, icon: Icon }: {
  eyebrow: string
  title: ReactNode
  description?: ReactNode
  aside?: ReactNode
  icon?: LucideIcon
}) {
  return (
    <header className="flex flex-col gap-5 pb-6 pt-6 sm:pt-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-brand-700 shadow-[0_0_0_1px_rgb(16_185_129/0.2)]">
          {Icon && <Icon size={14} aria-hidden />}
          {eyebrow}
        </p>
        <h1 className="mt-3 text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[34px]">{title}</h1>
        {description && <p className="mt-2.5 max-w-[70ch] text-[14.5px] leading-relaxed text-muted">{description}</p>}
      </div>
      {aside}
    </header>
  )
}
