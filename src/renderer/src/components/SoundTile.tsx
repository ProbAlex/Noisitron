import { useEffect, useState, type DragEvent } from 'react'
import { MoreHorizontal, Music, Play, Square, Star } from 'lucide-react'
import type { PadSizePreference, Sound } from '@shared/types'
import { useSoundboardStore } from '../store/soundboard'
import { getIconObjectUrl } from '../utils/iconUrl'
import { formatAccelerator } from '../utils/accelerator'

interface SoundTileProps {
  sound: Sound
  playing: boolean
  nextSoundId: string | null
  padSize: PadSizePreference
  showKeybindBadges: boolean
  draggableEnabled?: boolean
  /** Optional custom reorder callback (used in Favorites so reordering never affects folder order). */
  onReorder?: (draggingId: string, beforeId: string | null) => void
}

export function SoundTile({
  sound,
  playing,
  nextSoundId,
  padSize,
  showKeybindBadges,
  draggableEnabled = true,
  onReorder
}: SoundTileProps) {
  const playSound = useSoundboardStore((s) => s.playSound)
  const stopSound = useSoundboardStore((s) => s.stopSound)
  const renameSound = useSoundboardStore((s) => s.renameSound)
  const toggleFavorite = useSoundboardStore((s) => s.toggleFavorite)
  const openInspector = useSoundboardStore((s) => s.openInspector)
  const inspected = useSoundboardStore((s) => s.inspectedSoundId === sound.id)
  const moveSound = useSoundboardStore((s) => s.moveSound)
  const setDraggingSoundId = useSoundboardStore((s) => s.setDraggingSoundId)
  const isDragging = useSoundboardStore((s) => s.draggingSoundId === sound.id)

  const [editing, setEditing] = useState(false)
  const [draftName, setDraftName] = useState(sound.name)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [dropSide, setDropSide] = useState<'before' | 'after' | null>(null)

  useEffect(() => {
    setDraftName(sound.name)
  }, [sound.name])

  useEffect(() => {
    let cancelled = false
    if (sound.imagePath) {
      void getIconObjectUrl(sound.imagePath).then((url) => {
        if (!cancelled) setImageUrl(url)
      })
    } else {
      setImageUrl(null)
    }
    return () => {
      cancelled = true
    }
  }, [sound.imagePath])

  function toggle(): void {
    if (playing) stopSound(sound.id)
    else void playSound(sound)
  }

  function sideOf(e: DragEvent): 'before' | 'after' {
    const rect = e.currentTarget.getBoundingClientRect()
    return e.clientX < rect.left + rect.width / 2 ? 'before' : 'after'
  }

  function onDragOver(e: DragEvent): void {
    if (!draggableEnabled) return
    const dragging = useSoundboardStore.getState().draggingSoundId
    if (!dragging) return
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'move'
    setDropSide(dragging === sound.id ? null : sideOf(e))
  }

  function onDrop(e: DragEvent): void {
    if (!draggableEnabled) return
    const dragging = useSoundboardStore.getState().draggingSoundId
    const side = sideOf(e)
    setDropSide(null)
    if (!dragging) return
    e.preventDefault()
    e.stopPropagation()
    setDraggingSoundId(null)
    if (dragging === sound.id) return
    const beforeId = side === 'before' ? sound.id : nextSoundId
    if (beforeId === dragging) return
    if (onReorder) onReorder(dragging, beforeId)
    else void moveSound(dragging, sound.folderId, beforeId)
  }

  function commitRename(): void {
    setEditing(false)
    const trimmed = draftName.trim()
    if (trimmed && trimmed !== sound.name) renameSound(sound.id, trimmed)
    else setDraftName(sound.name)
  }

  const iconBoxClass =
    padSize === 'compact'
      ? 'h-11 w-11 rounded-xl text-2xl'
      : padSize === 'large'
        ? 'h-16 w-16 rounded-2xl text-3xl'
        : 'h-14 w-14 rounded-xl text-[28px]'

  const padPaddingClass =
    padSize === 'compact' ? 'p-2.5 gap-2' : padSize === 'large' ? 'p-4 gap-3.5' : 'p-3 gap-2.5'

  const customVolume = Math.abs(sound.volume - 1) > 0.02

  return (
    <div
      role="button"
      tabIndex={0}
      draggable={draggableEnabled && !editing}
      onClick={() => {
        if (!editing) toggle()
      }}
      onKeyDown={(e) => {
        if (editing) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          toggle()
        }
      }}
      onDragStart={(e) => {
        if (!draggableEnabled) return
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', sound.name)
        setDraggingSoundId(sound.id)
      }}
      onDragEnd={() => {
        setDraggingSoundId(null)
        setDropSide(null)
      }}
      onDragOver={onDragOver}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropSide(null)
      }}
      onDrop={onDrop}
      onContextMenu={(e) => {
        e.preventDefault()
        openInspector(sound.id)
      }}
      className={`pressable group relative flex cursor-pointer flex-col items-center overflow-hidden rounded-2xl border text-center ${padPaddingClass} ${
        isDragging ? 'opacity-40' : ''
      } ${
        playing
          ? 'border-accent bg-accent-soft'
          : inspected
            ? 'border-line-strong bg-surface-hover'
            : 'border-line bg-surface hover:border-line-strong hover:bg-surface-hover'
      }`}
    >
      {/* Reorder insertion line */}
      {dropSide && (
        <span
          className={`pointer-events-none absolute -bottom-1 -top-1 z-10 w-1 rounded-full bg-accent ${
            dropSide === 'before' ? '-left-2' : '-right-2'
          }`}
        />
      )}

      {/* Dedicated Top Meta Row — prevents keybind badge from ever overlapping the icon well */}
      <div className="flex h-5 w-full items-center justify-between gap-1">
        <div className="min-w-0 flex-1 text-left">
          {showKeybindBadges && sound.keybind && (
            <span
              title={`Shortcut: ${formatAccelerator(sound.keybind)}`}
              className="inline-block max-w-full truncate rounded-md border border-line bg-surface-well px-1.5 py-0.5 font-mono text-[10px] font-medium leading-tight text-ink-secondary"
            >
              {formatAccelerator(sound.keybind)}
            </span>
          )}
        </div>

        <div
          onClick={(e) => e.stopPropagation()}
          className="flex shrink-0 items-center gap-0.5"
        >
          <button
            type="button"
            onClick={() => void toggleFavorite(sound.id)}
            title={sound.favorite ? 'Remove from favorites' : 'Add to favorites'}
            aria-label={sound.favorite ? 'Remove from favorites' : 'Add to favorites'}
            className={`flex h-5 w-5 items-center justify-center rounded-md transition-opacity ${
              sound.favorite
                ? 'text-accent opacity-100'
                : 'text-ink-muted opacity-0 hover:bg-surface-well hover:text-ink-primary focus:opacity-100 group-hover:opacity-100'
            }`}
          >
            <Star
              className="h-3.5 w-3.5"
              strokeWidth={1.75}
              fill={sound.favorite ? 'currentColor' : 'none'}
            />
          </button>

          <button
            type="button"
            onClick={() => openInspector(sound.id)}
            title="Edit sound"
            aria-label={`Edit ${sound.name}`}
            className={`flex h-5 w-5 items-center justify-center rounded-md text-ink-muted transition-opacity hover:bg-surface-well hover:text-ink-primary focus:opacity-100 ${
              inspected
                ? 'bg-surface-well text-ink-primary opacity-100'
                : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <MoreHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Pad Icon / Live Equalizer Well */}
      <div
        className={`relative flex items-center justify-center overflow-hidden border transition-colors ${iconBoxClass} ${
          playing
            ? 'border-accent/40 bg-surface-well'
            : 'border-line-subtle bg-surface-well'
        }`}
      >
        {imageUrl ? (
          <img src={imageUrl} alt="" className="h-full w-full object-cover" />
        ) : sound.emoji ? (
          <span className="leading-none">{sound.emoji}</span>
        ) : (
          <Music
            className={`h-6 w-6 ${playing ? 'text-accent' : 'text-ink-muted'}`}
            strokeWidth={1.75}
          />
        )}

        {/* Active playing overlay or subtle play/stop corner badge */}
        {playing ? (
          <span className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-[3px] bg-gradient-to-t from-black/65 to-transparent pb-1.5 pt-3">
            <span className="h-3 w-[3px] origin-bottom rounded-full bg-accent animate-eq-1" />
            <span className="h-4 w-[3px] origin-bottom rounded-full bg-accent animate-eq-2" />
            <span className="h-2.5 w-[3px] origin-bottom rounded-full bg-accent animate-eq-3" />
          </span>
        ) : (
          <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-md bg-surface/90 text-ink-secondary opacity-0 transition-opacity group-hover:opacity-100">
            <Play className="h-2.5 w-2.5 translate-x-[0.5px]" fill="currentColor" strokeWidth={0} />
          </span>
        )}

        {playing && (
          <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-md bg-accent-fill text-accent-ink opacity-0 transition-opacity group-hover:opacity-100">
            <Square className="h-2.5 w-2.5" fill="currentColor" strokeWidth={0} />
          </span>
        )}
      </div>

      {/* Sound Title */}
      {editing ? (
        <input
          autoFocus
          value={draftName}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setDraftName(e.target.value)}
          onBlur={commitRename}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Enter') commitRename()
            if (e.key === 'Escape') {
              setDraftName(sound.name)
              setEditing(false)
            }
          }}
          className="w-full rounded-lg bg-surface-well px-2 py-0.5 text-center text-[13px] font-medium text-ink-primary outline-none ring-1 ring-accent"
        />
      ) : (
        <span
          onDoubleClick={(e) => {
            e.stopPropagation()
            setEditing(true)
          }}
          className="line-clamp-2 w-full text-[13px] font-medium leading-snug text-ink-primary"
          title={`${sound.name} — Click to play · Double-click to rename`}
        >
          {sound.name}
        </span>
      )}

      {/* Subtle custom volume indicator along bottom edge */}
      {customVolume && (
        <div
          title={`Volume: ${Math.round(sound.volume * 100)}%`}
          className="absolute inset-x-0 bottom-0 h-[2px] bg-surface-well"
        >
          <div
            className="h-full bg-accent/70"
            style={{ width: `${Math.min(100, (sound.volume / 1.5) * 100)}%` }}
          />
        </div>
      )}
    </div>
  )
}
