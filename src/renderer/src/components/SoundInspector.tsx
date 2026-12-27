import { useEffect, useState } from 'react'
import {
  Check,
  Copy,
  ImagePlus,
  Music,
  Play,
  RotateCcw,
  Scissors,
  Smile,
  Square,
  Star,
  Terminal,
  Trash2,
  X
} from 'lucide-react'
import { useSoundboardStore } from '../store/soundboard'
import { VolumeSlider } from './VolumeSlider'
import { KeybindRecorder } from './KeybindRecorder'
import { EmojiPicker } from './EmojiPicker'
import { folderOptions } from '../utils/folders'
import { getIconObjectUrl } from '../utils/iconUrl'

export function SoundInspector() {
  const inspectedSoundId = useSoundboardStore((s) => s.inspectedSoundId)
  const closeInspector = useSoundboardStore((s) => s.closeInspector)
  const sound = useSoundboardStore((s) => s.sounds.find((x) => x.id === inspectedSoundId))
  const playing = useSoundboardStore((s) =>
    inspectedSoundId ? s.activeSoundIds.has(inspectedSoundId) : false
  )
  const folders = useSoundboardStore((s) => s.folders)
  const confirmDelete = useSoundboardStore((s) => s.confirmDelete)
  const globalShortcutsSupported = useSoundboardStore((s) => s.globalShortcutsSupported)

  const playSound = useSoundboardStore((s) => s.playSound)
  const stopSound = useSoundboardStore((s) => s.stopSound)
  const renameSound = useSoundboardStore((s) => s.renameSound)
  const toggleFavorite = useSoundboardStore((s) => s.toggleFavorite)
  const setSoundVolume = useSoundboardStore((s) => s.setSoundVolume)
  const setSoundEmoji = useSoundboardStore((s) => s.setSoundEmoji)
  const pickSoundImage = useSoundboardStore((s) => s.pickSoundImage)
  const clearSoundIcon = useSoundboardStore((s) => s.clearSoundIcon)
  const setSoundKeybind = useSoundboardStore((s) => s.setSoundKeybind)
  const setSoundFolder = useSoundboardStore((s) => s.setSoundFolder)
  const removeSound = useSoundboardStore((s) => s.removeSound)
  const openTrimEditor = useSoundboardStore((s) => s.openTrimEditor)

  const [draftName, setDraftName] = useState(sound?.name ?? '')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [confirmingRemove, setConfirmingRemove] = useState(false)
  const [emojiPickerAnchor, setEmojiPickerAnchor] = useState<{ x: number; y: number } | null>(null)
  const [execPath, setExecPath] = useState<string | null>(null)
  const [copiedCmd, setCopiedCmd] = useState(false)

  useEffect(() => {
    setDraftName(sound?.name ?? '')
    setConfirmingRemove(false)
    setEmojiPickerAnchor(null)
    setCopiedCmd(false)
  }, [sound?.id, sound?.name])

  useEffect(() => {
    let cancelled = false
    if (sound?.imagePath) {
      void getIconObjectUrl(sound.imagePath).then((url) => {
        if (!cancelled) setImageUrl(url)
      })
    } else {
      setImageUrl(null)
    }
    return () => {
      cancelled = true
    }
  }, [sound?.imagePath])

  useEffect(() => {
    if (!inspectedSoundId) return
    void window.api.app.getExecPath().then(setExecPath)
  }, [inspectedSoundId])

  useEffect(() => {
    if (!inspectedSoundId) return
    function onKeyDown(e: KeyboardEvent): void {
      if (e.key === 'Escape') closeInspector()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [inspectedSoundId, closeInspector])

  if (!inspectedSoundId || !sound) return null

  function commitName(): void {
    const trimmed = draftName.trim()
    if (trimmed && trimmed !== sound!.name) renameSound(sound!.id, trimmed)
    else setDraftName(sound!.name)
  }

  function handleRemove(): void {
    if (confirmDelete && !confirmingRemove) {
      setConfirmingRemove(true)
      return
    }
    void removeSound(sound!.id)
  }

  const cliCommand = execPath ? `${execPath} --play="${sound.name}"` : null

  return (
    <aside
      aria-label="Sound inspector"
      className="flex w-[320px] shrink-0 flex-col border-l border-line-subtle bg-rail animate-panel-in"
    >
      {/* Header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-line-subtle px-4">
        <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Edit Sound
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void toggleFavorite(sound.id)}
            title={sound.favorite ? 'Remove from favorites' : 'Pin to favorites'}
            className={`pressable flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
              sound.favorite
                ? 'border-accent/40 bg-accent-soft text-accent'
                : 'border-transparent text-ink-muted hover:bg-surface-hover hover:text-ink-primary'
            }`}
          >
            <Star
              className="h-4 w-4"
              strokeWidth={1.75}
              fill={sound.favorite ? 'currentColor' : 'none'}
            />
          </button>
          <button
            type="button"
            onClick={closeInspector}
            aria-label="Close inspector"
            className="pressable flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">
        {/* Preview + Name */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => (playing ? stopSound(sound.id) : void playSound(sound))}
            title={playing ? 'Stop preview' : 'Play sound'}
            className={`pressable relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border text-2xl transition-colors ${
              playing
                ? 'border-accent bg-accent-soft'
                : 'border-line bg-surface-well hover:border-line-strong'
            }`}
          >
            {imageUrl ? (
              <img src={imageUrl} alt="" className="h-full w-full object-cover" />
            ) : sound.emoji ? (
              <span>{sound.emoji}</span>
            ) : (
              <Music className="h-5 w-5 text-ink-muted" strokeWidth={1.75} />
            )}
            <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-md bg-accent-fill text-accent-ink">
              {playing ? (
                <Square className="h-2.5 w-2.5" fill="currentColor" strokeWidth={0} />
              ) : (
                <Play className="h-2.5 w-2.5 translate-x-[0.5px]" fill="currentColor" strokeWidth={0} />
              )}
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <label className="text-[11px] font-medium text-ink-muted">Name</label>
            <input
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => e.key === 'Enter' && commitName()}
              className="mt-1 w-full rounded-xl border border-line bg-surface-well px-3 py-1.5 text-sm font-medium text-ink-primary outline-none focus:border-accent"
            />
          </div>
        </div>

        {/* Pad Icon */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-ink-secondary">Pad Icon</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                setEmojiPickerAnchor((prev) =>
                  prev ? null : { x: rect.left - 80, y: rect.bottom + 6 }
                )
              }}
              className="pressable inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 py-2 text-xs font-medium text-ink-primary hover:border-line-strong hover:bg-surface-hover"
            >
              <Smile className="h-3.5 w-3.5 text-ink-secondary" strokeWidth={1.75} />
              <span>Emoji</span>
            </button>
            <button
              type="button"
              onClick={() => void pickSoundImage(sound.id)}
              className="pressable inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 py-2 text-xs font-medium text-ink-primary hover:border-line-strong hover:bg-surface-hover"
            >
              <ImagePlus className="h-3.5 w-3.5 text-ink-secondary" strokeWidth={1.75} />
              <span>Image</span>
            </button>
            {(sound.emoji || sound.imagePath) && (
              <button
                type="button"
                onClick={() => void clearSoundIcon(sound.id)}
                title="Reset icon"
                className="pressable flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted hover:border-danger hover:text-danger"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>

        {emojiPickerAnchor && (
          <EmojiPicker
            value={sound.emoji}
            anchorX={emojiPickerAnchor.x}
            anchorY={emojiPickerAnchor.y}
            onSelect={(emoji) => void setSoundEmoji(sound.id, emoji)}
            onClose={() => setEmojiPickerAnchor(null)}
          />
        )}

        {/* Volume */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">Sound Volume</span>
            <div className="flex items-center gap-2">
              {Math.abs(sound.volume - 1) > 0.01 && (
                <button
                  type="button"
                  onClick={() => setSoundVolume(sound.id, 1)}
                  title="Reset to 100%"
                  className="inline-flex items-center gap-1 text-[11px] text-accent hover:underline"
                >
                  <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                  <span>Reset</span>
                </button>
              )}
              <span className="font-mono text-xs tabular-nums text-ink-muted">
                {Math.round(sound.volume * 100)}%
              </span>
            </div>
          </div>
          <VolumeSlider value={sound.volume} onChange={(v) => setSoundVolume(sound.id, v)} />
        </div>

        {/* Trim Audio */}
        <button
          type="button"
          onClick={() => openTrimEditor(sound.id)}
          className="pressable flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm font-medium text-ink-primary hover:border-line-strong hover:bg-surface-hover"
        >
          <Scissors className="h-4 w-4 text-accent" strokeWidth={1.75} />
          <span>Trim Audio Waveform</span>
        </button>

        {/* Global Keybind */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-ink-secondary">Global Keybind</span>
          <KeybindRecorder
            value={sound.keybind}
            onSet={(accel) => setSoundKeybind(sound.id, accel)}
            supported={globalShortcutsSupported}
          />
        </div>

        {/* Folder */}
        {folders.length > 0 && (
          <label className="flex flex-col gap-2">
            <span className="text-xs font-medium text-ink-secondary">Folder</span>
            <select
              value={sound.folderId ?? ''}
              onChange={(e) => void setSoundFolder(sound.id, e.target.value || null)}
              className="rounded-xl border border-line bg-surface-well px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent"
            >
              <option value="">Soundboard (Root)</option>
              {folderOptions(folders).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
        )}

        {/* Stream Deck / CLI Quick Copy */}
        <div className="flex flex-col gap-2 border-t border-line-subtle pt-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
            <Terminal className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
            <span>Stream Deck / CLI trigger</span>
          </div>
          <button
            type="button"
            disabled={!cliCommand}
            onClick={() => {
              if (!cliCommand) return
              void window.api.app.copyToClipboard(cliCommand)
              setCopiedCmd(true)
              setTimeout(() => setCopiedCmd(false), 1400)
            }}
            className="pressable flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-well px-3 py-2 text-left text-xs text-ink-secondary hover:border-line-strong hover:text-ink-primary disabled:opacity-40"
          >
            <code className="min-w-0 flex-1 truncate font-mono text-[11px]">
              --play="{sound.name}"
            </code>
            <span className="inline-flex shrink-0 items-center gap-1 font-medium text-ink-primary">
              {copiedCmd ? (
                <>
                  <Check className="h-3.5 w-3.5 text-live" strokeWidth={2} />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
                  <span>Copy</span>
                </>
              )}
            </span>
          </button>
        </div>
      </div>

      {/* Footer Delete */}
      <div className="border-t border-line-subtle p-4">
        <button
          type="button"
          onClick={handleRemove}
          onBlur={() => setConfirmingRemove(false)}
          className={`pressable flex w-full items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors ${
            confirmingRemove
              ? 'border-danger bg-danger-soft text-danger'
              : 'border-line bg-surface text-ink-secondary hover:border-danger hover:text-danger'
          }`}
        >
          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
          <span>{confirmingRemove ? 'Click again to delete' : 'Remove Sound'}</span>
        </button>
      </div>
    </aside>
  )
}
