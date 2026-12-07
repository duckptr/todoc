/** todoc 로고: 산 능선 + 하트 (팀 로고 원안을 SVG로 재작성) */
export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size * (255 / 175)} height={size} viewBox="0 0 255 175" aria-hidden="true">
      <path
        d="M20 155 L60 104 L82 128 L125 72 L170 130 L195 102 L235 155"
        fill="none"
        stroke="#0f1d2b"
        strokeWidth={22}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M125 58 C125 58 103 44 103 30 C103 18 119 14 125 26 C131 14 147 18 147 30 C147 44 125 58 125 58 Z"
        fill="#c8363a"
      />
    </svg>
  )
}

export default function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      <span className="font-brand text-[21px] font-black leading-none tracking-[-0.02em] text-ink">todoc</span>
    </span>
  )
}
