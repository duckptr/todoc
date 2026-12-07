/** 비율 링 (히어로 카드용). value/total 을 원호로 표시 */
export default function ProgressRing({ value, total, size = 148 }: { value: number; total: number; size?: number }) {
  const stroke = Math.max(6, Math.round(size / 12))
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const frac = value / total
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${total}곳 중 ${value}곳`}>
      <defs>
        <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a7f3d0" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(255 255 255 / 0.14)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="url(#ring-grad)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - frac)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ filter: 'drop-shadow(0 0 8px rgb(167 243 208 / 0.6))' }}
        className="[animation:ring-in_1100ms_var(--ease-soft)_both]"
      />
      <text x="50%" y="47%" textAnchor="middle" className="num fill-white font-extrabold" style={{ fontSize: size * 0.26 }}>
        {value}
      </text>
      <text x="50%" y="68%" textAnchor="middle" className="fill-brand-100 font-semibold" style={{ fontSize: Math.max(9, size * 0.09) }}>
        / {total}곳
      </text>
      <style>{`@keyframes ring-in { from { stroke-dashoffset: ${c}; } }`}</style>
    </svg>
  )
}
