import * as ToggleGroup from '@radix-ui/react-toggle-group'

type Item<T extends string> = { value: T; label: string }

/** 단일 선택 필터 탭 (Radix ToggleGroup: 방향키 이동, radio 의미) */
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
      className="flex max-w-full flex-wrap gap-1 rounded-xl bg-subtle p-1 ring-1 ring-line/70"
    >
      {items.map((it) => (
        <ToggleGroup.Item
          key={it.value}
          value={it.value}
          className="rounded-[9px] px-3 py-1.5 text-[12.5px] font-semibold text-muted transition-[color,background-color,box-shadow,transform] duration-200 ease-[var(--ease-soft)] hover:bg-white/70 hover:text-ink active:scale-[0.97] data-[state=on]:bg-white data-[state=on]:text-brand-800 data-[state=on]:shadow-[0_1px_2px_rgb(11_31_26/0.08),0_0_0_1px_rgb(16_185_129/0.25),0_4px_10px_-4px_rgb(4_120_87/0.3)]"
        >
          {it.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}
