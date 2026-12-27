interface ToggleSwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  description?: string
  disabled?: boolean
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false
}: ToggleSwitchProps) {
  const control = (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${
        checked
          ? 'border-accent-fill bg-accent-fill'
          : 'border-line-strong bg-surface-well'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${
          checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  )

  if (!label && !description) return control

  return (
    <div
      onClick={() => !disabled && onChange(!checked)}
      className={`flex items-center justify-between gap-4 ${disabled ? 'opacity-50' : 'cursor-pointer'}`}
    >
      <div className="min-w-0 flex-1">
        {label && <div className="text-sm font-medium text-ink-primary">{label}</div>}
        {description && (
          <div className="mt-0.5 text-xs leading-relaxed text-ink-muted">{description}</div>
        )}
      </div>
      <div onClick={(e) => e.stopPropagation()}>{control}</div>
    </div>
  )
}
