import * as Tooltip from '@radix-ui/react-tooltip'
import type { ReactNode } from 'react'

/** 용어 설명 툴팁. 버튼이라 키보드 포커스로도 열린다 */
export default function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip.Root delayDuration={150}>
      <Tooltip.Trigger asChild>
        <button
          type="button"
          aria-label={`${label} 설명`}
          className="inline-flex size-[18px] items-center justify-center rounded-full border border-line-strong align-[-3px] text-[11px] font-bold text-muted transition-colors duration-200 hover:border-accent hover:bg-accent-soft hover:text-accent data-[state=delayed-open]:border-accent data-[state=delayed-open]:text-accent"
        >
          ?
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="top"
          sideOffset={6}
          className="tip z-50 max-w-[280px] rounded-lg bg-ink px-3 py-2 text-[12.5px] leading-relaxed text-white shadow-[var(--shadow-pop)]"
        >
          {children}
          <Tooltip.Arrow className="fill-ink" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
