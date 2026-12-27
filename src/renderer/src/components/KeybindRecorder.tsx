import { useEffect, useState } from 'react'
import { Keyboard, X } from 'lucide-react'
import { buildAccelerator, formatAccelerator, isModifierOnly } from '../utils/accelerator'

interface KeybindRecorderProps {
  value: string | null
  onSet: (accelerator: string | null) => Promise<{ ok: boolean; error?: string }>
  supported: boolean
  placeholder?: string
}

export function KeybindRecorder({
  value,
  onSet,
  supported,
  placeholder = 'Click to record shortcut'
}: KeybindRecorderProps) {
  const [recording, setRecording] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!recording) return

    function onKeyDown(e: KeyboardEvent): void {
      e.preventDefault()
      e.stopPropagation()

      if (e.key === 'Escape') {
        setRecording(false)
        return
      }
      if (isModifierOnly(e)) return

      const attempt = buildAccelerator(e)
      if (attempt.error || !attempt.accelerator) {
        setError(attempt.error)
        return
      }

      setRecording(false)
      setError(null)
      void onSet(attempt.accelerator).then((result) => {
        if (!result.ok) setError(result.error ?? 'Could not register that shortcut.')
      })
    }

    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [recording, onSet])

  if (!supported) {
    return (
      <div className="rounded-xl border border-warn/30 bg-warn-soft px-3 py-2.5 text-xs leading-relaxed text-warn">
        Global shortcuts aren't available in this desktop session (common on Wayland). Use the
        Stream Deck or command-line trigger in Library &amp; Integrations instead.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setError(null)
            setRecording(true)
          }}
          className={`pressable flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
            recording
              ? 'border-accent bg-accent-soft text-accent'
              : 'border-line bg-surface-well text-ink-primary hover:border-line-strong'
          }`}
        >
          <Keyboard className="h-4 w-4 shrink-0 opacity-75" strokeWidth={1.75} />
          <span
            className={`truncate ${
              value || recording ? 'font-mono text-xs font-medium' : 'text-ink-muted'
            }`}
          >
            {recording
              ? 'Press keys… (Esc to cancel)'
              : value
                ? formatAccelerator(value)
                : placeholder}
          </span>
        </button>
        {value && !recording && (
          <button
            type="button"
            onClick={() => {
              setError(null)
              void onSet(null)
            }}
            title="Clear shortcut"
            aria-label="Clear shortcut"
            className="pressable flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted hover:border-danger hover:text-danger"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        )}
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  )
}
