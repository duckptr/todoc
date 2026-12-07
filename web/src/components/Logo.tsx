/** todoc 로고: 산 능선 + 하트 (팀 로고 원안을 SVG로 재작성) */
export function LogoMark({ size = 26, ink = '#0b1f1a', heart = '#c8363a' }: { size?: number; ink?: string; heart?: string }) {
  return (
    <svg width={size * (255 / 175)} height={size} viewBox="0 0 255 175" aria-hidden="true">
      <path
        d="M20 155 L60 104 L82 128 L125 72 L170 130 L195 102 L235 155"
        fill="none"
        stroke={ink}
        strokeWidth={22}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M125 58 C125 58 103 44 103 30 C103 18 119 14 125 26 C131 14 147 18 147 30 C147 44 125 58 125 58 Z"
        fill={heart}
      />
    </svg>
  )
}

/** 사이드바·헤더용 로고: 에메랄드 타일 + 워드마크 */
export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="icon-tile size-9 bg-gradient-to-br from-brand-500 to-brand-700 shadow-[0_6px_14px_-6px_rgb(4_120_87/0.7)]">
        <LogoMark size={15} ink="#ffffff" heart="#fecaca" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-brand text-[20px] font-black tracking-[-0.02em] text-ink">todoc</span>
        {!compact && <span className="mt-1 text-[10.5px] font-semibold tracking-[0.08em] text-brand-700 uppercase">Health Analytics</span>}
      </span>
    </span>
  )
}
