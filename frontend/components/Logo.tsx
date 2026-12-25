interface LogoProps {
  size?: number
}

// Teal tile with the Devanagari "ग" (ga) and an amber dot for the voice that
// starts every request.
export default function Logo({ size = 36 }: LogoProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="gangu-logo">
      <rect x="1" y="3" width="36" height="36" rx="11" fill="#0F766E" />
      <text x="18.5" y="29.5" textAnchor="middle" fontFamily="var(--font-hindi), sans-serif" fontWeight="700" fontSize="22" fill="#FFFFFF">
        ग
      </text>
      <circle cx="34" cy="6" r="5" fill="#F2A81D" stroke="#FFFFFF" strokeWidth="2" />
    </svg>
  )
}
