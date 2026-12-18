interface LogoProps {
  size?: number
}

// Neel tile carrying the Devanagari "ग" (ga), with a turmeric dot for the
// voice that starts every request.
export default function Logo({ size = 36 }: LogoProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="gangu-logo">
      <rect x="2" y="2" width="36" height="36" rx="10" fill="#1E2A66" />
      <text x="19.5" y="28.5" textAnchor="middle" fontFamily="var(--font-mukta), Mukta, sans-serif" fontWeight="800" fontSize="24" fill="#FFFFFF">
        ग
      </text>
      <circle cx="32" cy="8" r="5" fill="#F2B200" stroke="#F5F7FB" strokeWidth="2" />
    </svg>
  )
}
