import { Headphones, Mic, MicOff, Square, VolumeX } from 'lucide-react'
import { useSoundboardStore } from '../store/soundboard'
import { VolumeSlider } from './VolumeSlider'
import { formatAccelerator } from '../utils/accelerator'

export function GlobalVolumeBar() {
  const globalMicVolume = useSoundboardStore((s) => s.globalMicVolume)
  const globalHeadphoneVolume = useSoundboardStore((s) => s.globalHeadphoneVolume)
  const micMuted = useSoundboardStore((s) => s.micMuted)
  const headphoneMuted = useSoundboardStore((s) => s.headphoneMuted)
  const setGlobalMicVolume = useSoundboardStore((s) => s.setGlobalMicVolume)
  const setGlobalHeadphoneVolume = useSoundboardStore((s) => s.setGlobalHeadphoneVolume)
  const toggleMicMuted = useSoundboardStore((s) => s.toggleMicMuted)
  const toggleHeadphoneMuted = useSoundboardStore((s) => s.toggleHeadphoneMuted)
  const activeSoundIds = useSoundboardStore((s) => s.activeSoundIds)
  const stopAllSounds = useSoundboardStore((s) => s.stopAllSounds)
  const stopAllKeybind = useSoundboardStore((s) => s.stopAllKeybind)

  const playingCount = activeSoundIds.size

  return (
    <footer className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-line-subtle bg-rail px-5 py-3">
      {/* Soundboard -> Virtual Mic Bus */}
      <div className="flex min-w-[200px] flex-1 items-center gap-3">
        <button
          type="button"
          onClick={toggleMicMuted}
          title={micMuted ? 'Unmute sounds sent to Discord' : 'Mute sounds sent to Discord'}
          aria-label={micMuted ? 'Unmute sounds sent to mic' : 'Mute sounds sent to mic'}
          className={`pressable flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
            micMuted
              ? 'border-danger/35 bg-danger-soft text-danger'
              : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink-primary'
          }`}
        >
          {micMuted ? <MicOff className="h-4 w-4" strokeWidth={1.75} /> : <Mic className="h-4 w-4" strokeWidth={1.75} />}
        </button>
        <div className="min-w-0 flex-1">
          <VolumeSlider
            label="Soundboard → Mic"
            value={globalMicVolume}
            muted={micMuted}
            onChange={setGlobalMicVolume}
          />
        </div>
      </div>

      <div className="hidden h-7 w-px bg-line-subtle sm:block" />

      {/* Soundboard -> Headphones Monitor Bus */}
      <div className="flex min-w-[200px] flex-1 items-center gap-3">
        <button
          type="button"
          onClick={toggleHeadphoneMuted}
          title={headphoneMuted ? 'Unmute headphones monitor' : 'Mute headphones monitor'}
          aria-label={headphoneMuted ? 'Unmute headphones' : 'Mute headphones'}
          className={`pressable flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
            headphoneMuted
              ? 'border-danger/35 bg-danger-soft text-danger'
              : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink-primary'
          }`}
        >
          {headphoneMuted ? (
            <VolumeX className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <Headphones className="h-4 w-4" strokeWidth={1.75} />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <VolumeSlider
            label="Headphones"
            value={globalHeadphoneVolume}
            muted={headphoneMuted}
            onChange={setGlobalHeadphoneVolume}
          />
        </div>
      </div>

      {/* Stop All Control */}
      <div className="flex shrink-0 items-center gap-2.5">
        {playingCount > 0 && (
          <span className="font-mono text-xs tabular-nums text-accent">
            {playingCount} playing
          </span>
        )}
        <button
          type="button"
          onClick={stopAllSounds}
          disabled={playingCount === 0}
          title={stopAllKeybind ? `Stop all (${formatAccelerator(stopAllKeybind)})` : 'Stop all playing sounds'}
          className={`pressable inline-flex h-9 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
            playingCount > 0
              ? 'border-danger/50 bg-danger-soft text-danger hover:border-danger'
              : 'border-line bg-surface text-ink-secondary'
          }`}
        >
          <Square className="h-3 w-3" fill="currentColor" strokeWidth={0} />
          <span>Stop all</span>
          {stopAllKeybind && (
            <kbd className="rounded bg-surface-well px-1.5 py-0.5 font-mono text-[10px] font-normal text-ink-muted">
              {formatAccelerator(stopAllKeybind)}
            </kbd>
          )}
        </button>
      </div>
    </footer>
  )
}
