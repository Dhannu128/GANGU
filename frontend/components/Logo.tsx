interface LogoProps {
  size?: number
}

// The talking bag: a shopping bag, a speech bubble and a smile in one shape.
// The same drawing is in app/icon.svg and app/apple-icon.png.
export default function Logo({ size = 36 }: LogoProps) {
  return (
    <svg width={size} height={size} viewBox="6 10 108 108" aria-hidden="true" className="gangu-logo">
      <path d="M41 50V34a19 19 0 0 1 38 0V50" fill="none" stroke="#F2A81D" strokeWidth="9.5" />
      <path d="M34 36H86Q98 36 99.7 47.5L105 82Q108 102 89 102H57L37 115Q29 120 29 110.5V101.7Q12 100 15 82L20.3 47.5Q22 36 34 36Z" fill="#0F766E" />
      <ellipse cx="45" cy="60" rx="5.6" ry="7" fill="#FFFFFF" />
      <ellipse cx="75" cy="60" rx="5.6" ry="7" fill="#FFFFFF" />
      <path d="M42 77Q60 93 78 77" fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
    </svg>
  )
}
