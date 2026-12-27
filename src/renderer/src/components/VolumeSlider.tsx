interface VolumeSliderProps {
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  label?: string
  compact?: boolean
  muted?: boolean
  unit?: 'ratio' | 'percent'
}

export function VolumeSlider({
  value,
  onChange,
  min = 0,
  max = 1.5,
  step = 0.01,
  label,
  compact = false,
  muted = false,
  unit = 'ratio'
}: VolumeSliderProps) {
  const effectiveValue = muted ? 0 : value
  const pct = Math.round(unit === 'percent' ? effectiveValue : effectiveValue * 100)
  const fillPct = Math.min(100, Math.max(0, ((effectiveValue - min) / (max - min)) * 100))

  const trackStyle = {
    background: `linear-gradient(to right, ${muted ? 'var(--ink-muted-hex)' : 'var(--accent-hex)'} ${fillPct}%, var(--well-hex) ${fillPct}%)`
  }

  return (
    <div className={compact ? 'flex items-center gap-2.5' : 'flex flex-col gap-1.5'}>
      {label && !compact && (
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="text-ink-secondary">{label}</span>
          <span className="font-mono tabular-nums text-ink-muted">{pct}%</span>
        </div>
      )}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={effectiveValue}
        onChange={(e) => onChange(Number(e.target.value))}
        style={trackStyle}
        className={`studio-range ${compact ? 'w-24' : 'w-full'}`}
      />
      {compact && (
        <span className="w-10 shrink-0 text-right font-mono text-xs tabular-nums text-ink-muted">
          {pct}%
        </span>
      )}
    </div>
  )
}
