interface LogoProps {
  size?: number
}

// The mark is a folded parchi in neel ink carrying the Devanagari "ग" (ga),
// with a turmeric dot for the voice that starts every request.
export default function Logo({ size = 36 }: LogoProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="gangu-logo">
      <path d="M6 4h22l6 6v26H6z" fill="#1E2A66" />
      <path d="M28 4v6h6z" fill="#3B4994" />
      <line x1="11" y1="4" x2="11" y2="36" stroke="#C0392B" strokeWidth="1.5" />
      <text
        x="21.5"
        y="29"
        textAnchor="middle"
        fontFamily="var(--font-mukta), Mukta, sans-serif"
        fontWeight="800"
        fontSize="25"
        fill="#FFFFFF"
      >
        ग
      </text>
      <circle cx="31.5" cy="31.5" r="4.5" fill="#F2B200" stroke="#F5F7FB" strokeWidth="2" />
    </svg>
  )
}
