interface BrandMarkProps {
  className?: string
}

/** Tactile sound-pad / acoustic wave mark for Noisitron. */
export function BrandMark({ className = 'h-7 w-7' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <rect width="28" height="28" rx="7" fill="var(--accent-fill-hex)" />
      <rect x="6.5" y="11" width="2.8" height="6" rx="1.4" fill="var(--accent-ink-hex)" fillOpacity="0.82" />
      <rect x="11.1" y="7" width="2.8" height="14" rx="1.4" fill="var(--accent-ink-hex)" />
      <rect x="15.7" y="9.5" width="2.8" height="9" rx="1.4" fill="var(--accent-ink-hex)" fillOpacity="0.92" />
      <rect x="20.3" y="12" width="2.2" height="4" rx="1.1" fill="var(--accent-ink-hex)" fillOpacity="0.72" />
    </svg>
  )
}
