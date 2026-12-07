import * as ToggleGroup from '@radix-ui/react-toggle-group'

type Item<T extends string> = { value: T; label: string }

/** 단일 선택 세그먼트 컨트롤 (Radix ToggleGroup: 방향키 이동, aria 상태 제공) */
export default function Segmented<T extends string>({ items, value, onChange, label }: {
  items: Item<T>[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      className="flex max-w-full flex-wrap gap-1 rounded-[10px] bg-subtle p-1"
    >
      {items.map((it) => (
        <ToggleGroup.Item
          key={it.value}
          value={it.value}
          className="rounded-[7px] px-3 py-1.5 text-[13px] font-medium text-muted transition-[color,background-color,box-shadow,transform] duration-200 ease-[var(--ease-soft)] hover:bg-white/60 hover:text-ink active:scale-[0.97] data-[state=on]:bg-surface data-[state=on]:text-ink data-[state=on]:shadow-[0_1px_2px_rgb(15_29_43/0.08),0_0_0_1px_rgb(15_29_43/0.06)]"
        >
          {it.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}
