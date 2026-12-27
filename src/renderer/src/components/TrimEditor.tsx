import { useEffect, useRef, useState } from 'react'
import { Play, Scissors, Square, X } from 'lucide-react'
import { useSoundboardStore } from '../store/soundboard'
import { encodeWav } from '../utils/wav'

const CANVAS_WIDTH = 640
const CANVAS_HEIGHT = 152
const MIN_SELECTION_SECONDS = 0.05

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = (seconds % 60).toFixed(2)
  return `${m}:${s.padStart(5, '0')}`
}

function drawWaveform(canvas: HTMLCanvasElement, data: Float32Array): void {
  const dpr = window.devicePixelRatio || 1
  canvas.width = CANVAS_WIDTH * dpr
  canvas.height = CANVAS_HEIGHT * dpr
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  const mid = CANVAS_HEIGHT / 2
  const samplesPerPixel = Math.max(1, Math.floor(data.length / CANVAS_WIDTH))

  // Center zero line
  ctx.strokeStyle = 'rgba(150, 146, 138, 0.2)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, mid + 0.5)
  ctx.lineTo(CANVAS_WIDTH, mid + 0.5)
  ctx.stroke()

  const accent =
    getComputedStyle(document.documentElement).getPropertyValue('--accent-hex').trim() || '#f26b29'
  ctx.strokeStyle = accent
  ctx.lineWidth = 1.2
  ctx.beginPath()
  for (let x = 0; x < CANVAS_WIDTH; x++) {
    const start = x * samplesPerPixel
    const end = Math.min(data.length, start + samplesPerPixel)
    let min = 0
    let max = 0
    for (let i = start; i < end; i++) {
      const v = data[i]
      if (v < min) min = v
      if (v > max) max = v
    }
    ctx.moveTo(x + 0.5, mid - max * (mid - 8))
    ctx.lineTo(x + 0.5, mid - min * (mid - 8))
  }
  ctx.stroke()
}

export function TrimEditor() {
  const trimSoundId = useSoundboardStore((s) => s.trimSoundId)
  const sound = useSoundboardStore((s) => s.sounds.find((x) => x.id === trimSoundId))
  const closeTrimEditor = useSoundboardStore((s) => s.closeTrimEditor)
  const saveTrim = useSoundboardStore((s) => s.saveTrim)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const previewSourceRef = useRef<AudioBufferSourceNode | null>(null)
  const rafRef = useRef<number | null>(null)
  const dragRef = useRef<'start' | 'end' | null>(null)

  const [buffer, setBuffer] = useState<AudioBuffer | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [startRatio, setStartRatio] = useState(0)
  const [endRatio, setEndRatio] = useState(1)
  const [playheadRatio, setPlayheadRatio] = useState<number | null>(null)
  const [previewing, setPreviewing] = useState(false)
  const [saving, setSaving] = useState(false)

  const startRatioRef = useRef(startRatio)
  const endRatioRef = useRef(endRatio)
  startRatioRef.current = startRatio
  endRatioRef.current = endRatio

  useEffect(() => {
    setBuffer(null)
    setLoadError(null)
    setStartRatio(0)
    setEndRatio(1)
    setPlayheadRatio(null)
    if (!sound) return

    let cancelled = false
    void (async () => {
      try {
        const bytes = await window.api.sounds.readFile(sound.filePath)
        const arrayBuffer = bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength
        ) as ArrayBuffer
        const ctx = audioCtxRef.current ?? new AudioContext()
        audioCtxRef.current = ctx
        const decoded = await ctx.decodeAudioData(arrayBuffer)
        if (!cancelled) setBuffer(decoded)
      } catch {
        if (!cancelled) setLoadError("Couldn't decode this audio file for trimming.")
      }
    })()

    return () => {
      cancelled = true
    }
  }, [sound?.id])

  useEffect(() => {
    if (buffer && canvasRef.current) drawWaveform(canvasRef.current, buffer.getChannelData(0))
  }, [buffer])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      previewSourceRef.current?.stop()
      void audioCtxRef.current?.close()
    }
  }, [])

  function stopPreview(): void {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    try {
      previewSourceRef.current?.stop()
    } catch {
      // already stopped
    }
    previewSourceRef.current = null
    setPreviewing(false)
    setPlayheadRatio(null)
  }

  function togglePreview(): void {
    if (!buffer) return
    if (previewing) {
      stopPreview()
      return
    }
    const ctx = audioCtxRef.current
    if (!ctx) return
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    const startSec = startRatioRef.current * buffer.duration
    const durSec = Math.max(0.01, endRatioRef.current * buffer.duration - startSec)
    const startedAt = ctx.currentTime

    source.onended = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      previewSourceRef.current = null
      setPreviewing(false)
      setPlayheadRatio(null)
    }

    source.start(0, startSec, durSec)
    previewSourceRef.current = source
    setPreviewing(true)

    const tick = (): void => {
      const elapsed = ctx.currentTime - startedAt
      if (elapsed <= durSec) {
        setPlayheadRatio((startSec + elapsed) / buffer.duration)
        rafRef.current = requestAnimationFrame(tick)
      }
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  useEffect(() => {
    if (!trimSoundId) return
    function onKeyDown(e: KeyboardEvent): void {
      if (e.key === 'Escape') {
        stopPreview()
        closeTrimEditor()
      } else if (e.key === ' ' && buffer) {
        e.preventDefault()
        togglePreview()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [trimSoundId, closeTrimEditor, buffer, previewing])

  if (!trimSoundId || !sound) return null

  function ratioFromClientX(clientX: number): number {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect) return 0
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
  }

  function startDrag(which: 'start' | 'end'): void {
    dragRef.current = which
    function onMove(e: PointerEvent): void {
      const ratio = ratioFromClientX(e.clientX)
      const minGap = buffer ? MIN_SELECTION_SECONDS / buffer.duration : 0.01
      if (dragRef.current === 'start') {
        setStartRatio(Math.min(ratio, endRatioRef.current - minGap))
      } else if (dragRef.current === 'end') {
        setEndRatio(Math.max(ratio, startRatioRef.current + minGap))
      }
    }
    function onUp(): void {
      dragRef.current = null
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  async function handleSave(): Promise<void> {
    if (!buffer || !sound) return
    stopPreview()
    setSaving(true)
    try {
      const startSample = Math.floor(startRatio * buffer.length)
      const endSample = Math.max(startSample + 1, Math.floor(endRatio * buffer.length))
      const channels: Float32Array[] = []
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        channels.push(buffer.getChannelData(ch).slice(startSample, endSample))
      }
      const bytes = encodeWav(channels, buffer.sampleRate)
      await saveTrim(sound.id, bytes)
    } finally {
      setSaving(false)
    }
  }

  const duration = buffer?.duration ?? 0
  const selectedDuration = Math.max(0, endRatio - startRatio) * duration

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-6 backdrop-blur-[2px] animate-fade-in"
      onClick={() => {
        stopPreview()
        closeTrimEditor()
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-[700px] flex-col gap-5 rounded-2xl border border-line-strong bg-surface-elevated p-6 shadow-2xl shadow-black/50 animate-pop-in"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Scissors className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-ink-primary">Trim "{sound.name}"</h2>
              <p className="text-xs text-ink-muted">
                Drag the orange handles to keep only the part you want. Press Space to preview.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopPreview()
              closeTrimEditor()
            }}
            aria-label="Close trim editor"
            className="pressable flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {loadError && (
          <p className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
            {loadError}
          </p>
        )}

        {!buffer && !loadError && (
          <div className="flex h-[152px] items-center justify-center rounded-xl border border-line bg-surface-well text-sm text-ink-muted">
            Loading waveform…
          </div>
        )}

        {buffer && (
          <>
            <div
              ref={trackRef}
              className="relative w-full select-none overflow-hidden rounded-xl border border-line bg-surface-well"
              style={{ height: CANVAS_HEIGHT }}
            >
              <canvas ref={canvasRef} className="h-full w-full" />

              {/* Cut regions */}
              <div
                className="pointer-events-none absolute inset-y-0 left-0 bg-black/55"
                style={{ width: `${startRatio * 100}%` }}
              />
              <div
                className="pointer-events-none absolute inset-y-0 right-0 bg-black/55"
                style={{ width: `${(1 - endRatio) * 100}%` }}
              />

              {/* Active selection frame */}
              <div
                className="pointer-events-none absolute inset-y-0 border-y-2 border-accent/80"
                style={{
                  left: `${startRatio * 100}%`,
                  width: `${(endRatio - startRatio) * 100}%`
                }}
              />

              {/* Live Playhead */}
              {playheadRatio !== null && (
                <div
                  className="pointer-events-none absolute inset-y-0 w-[2px] bg-ink-primary"
                  style={{ left: `${playheadRatio * 100}%` }}
                />
              )}

              {/* Start Handle */}
              <div
                onPointerDown={(e) => {
                  e.preventDefault()
                  startDrag('start')
                }}
                title="Drag to set start"
                className="absolute inset-y-0 flex w-4 -translate-x-1/2 cursor-ew-resize items-center justify-center"
                style={{ left: `${startRatio * 100}%` }}
              >
                <div className="flex h-full w-1.5 items-center justify-center rounded-full bg-accent">
                  <div className="h-5 w-0.5 rounded-full bg-white/90" />
                </div>
              </div>

              {/* End Handle */}
              <div
                onPointerDown={(e) => {
                  e.preventDefault()
                  startDrag('end')
                }}
                title="Drag to set end"
                className="absolute inset-y-0 flex w-4 -translate-x-1/2 cursor-ew-resize items-center justify-center"
                style={{ left: `${endRatio * 100}%` }}
              >
                <div className="flex h-full w-1.5 items-center justify-center rounded-full bg-accent">
                  <div className="h-5 w-0.5 rounded-full bg-white/90" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between font-mono text-xs tabular-nums text-ink-secondary">
              <span>Start {formatTime(startRatio * duration)}</span>
              <span className="rounded-md bg-surface-well px-2.5 py-1 text-ink-primary">
                Selection {formatTime(selectedDuration)}
              </span>
              <span>End {formatTime(endRatio * duration)}</span>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-line-subtle pt-4">
              <button
                type="button"
                onClick={togglePreview}
                className="pressable inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink-primary hover:border-line-strong hover:bg-surface-hover"
              >
                {previewing ? (
                  <>
                    <Square className="h-3.5 w-3.5 text-accent" fill="currentColor" strokeWidth={0} />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Play
                      className="h-3.5 w-3.5 text-accent"
                      fill="currentColor"
                      strokeWidth={0}
                    />
                    <span>Preview</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    stopPreview()
                    closeTrimEditor()
                  }}
                  className="pressable rounded-xl border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink-secondary hover:border-line-strong hover:text-ink-primary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className="pressable rounded-xl bg-accent-fill px-4 py-2 text-sm font-medium text-accent-ink hover:bg-accent-hover disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save Trim'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
