import { useState, type DragEvent } from 'react'
import {
  Check,
  Copy,
  FolderOpen,
  FolderUp,
  Plus,
  SearchX,
  ShoppingBag,
  Star,
  Upload
} from 'lucide-react'
import { getOrderedFavorites } from '@shared/ordering'
import { useSoundboardStore } from '../store/soundboard'
import { SoundTile } from './SoundTile'
import { FolderTile } from './FolderTile'
import { useFolderDropTarget } from '../utils/dnd'

function DiscordQuickTip() {
  const [copied, setCopied] = useState(false)
  const deviceLabel = 'Monitor of Noisitron_Virtual_Mic'

  return (
    <div className="mt-6 w-full max-w-md rounded-2xl border border-line bg-surface p-4 text-left">
      <div className="text-xs font-semibold text-ink-primary">Quick Discord setup</div>
      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
        In Discord, open <span className="font-medium text-ink-primary">Settings → Voice &amp; Video</span>{' '}
        and pick this as your Input Device:
      </p>
      <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-line bg-surface-well px-3 py-2">
        <code className="min-w-0 flex-1 truncate font-mono text-xs text-ink-primary">
          {deviceLabel}
        </code>
        <button
          type="button"
          onClick={() => {
            void window.api.app.copyToClipboard(deviceLabel)
            setCopied(true)
            setTimeout(() => setCopied(false), 1400)
          }}
          className="pressable inline-flex shrink-0 items-center gap-1 rounded-lg border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink-secondary hover:border-line-strong hover:text-ink-primary"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-live" strokeWidth={2} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" strokeWidth={1.75} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export function SoundGrid() {
  const sounds = useSoundboardStore((s) => s.sounds)
  const folders = useSoundboardStore((s) => s.folders)
  const favoriteOrder = useSoundboardStore((s) => s.favoriteOrder)
  const moveFavorite = useSoundboardStore((s) => s.moveFavorite)
  const setDraggingSoundId = useSoundboardStore((s) => s.setDraggingSoundId)
  const activeView = useSoundboardStore((s) => s.activeView)
  const selectedFolderId = useSoundboardStore((s) => s.selectedFolderId)
  const searchQuery = useSoundboardStore((s) => s.searchQuery)
  const setSearchQuery = useSoundboardStore((s) => s.setSearchQuery)
  const activeSoundIds = useSoundboardStore((s) => s.activeSoundIds)
  const padSize = useSoundboardStore((s) => s.padSize)
  const showKeybindBadges = useSoundboardStore((s) => s.showKeybindBadges)
  const importSounds = useSoundboardStore((s) => s.importSounds)
  const importFolder = useSoundboardStore((s) => s.importFolder)
  const importDroppedPaths = useSoundboardStore((s) => s.importDroppedPaths)
  const setActiveView = useSoundboardStore((s) => s.setActiveView)

  const [fileDragOver, setFileDragOver] = useState(false)
  const gridDrop = useFolderDropTarget(selectedFolderId, true, true)

  const trimmedQuery = searchQuery.trim().toLowerCase()
  const isSearching = trimmedQuery.length > 0

  const padMinWidth =
    padSize === 'compact' ? '128px' : padSize === 'large' ? '184px' : '152px'

  function isExternalFileDrag(e: DragEvent): boolean {
    const { draggingSoundId, draggingFolderId } = useSoundboardStore.getState()
    if (draggingSoundId || draggingFolderId) return false
    return e.dataTransfer.types.includes('Files')
  }

  function handleContainerDragOver(e: DragEvent): void {
    if (isExternalFileDrag(e)) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
      setFileDragOver(true)
      return
    }
    gridDrop.handlers.onDragOver(e)
  }

  function handleContainerDragLeave(e: DragEvent): void {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setFileDragOver(false)
    }
    gridDrop.handlers.onDragLeave(e)
  }

  function handleContainerDrop(e: DragEvent): void {
    if (isExternalFileDrag(e)) {
      e.preventDefault()
      setFileDragOver(false)
      const files = Array.from(e.dataTransfer.files)
      const paths = files
        .map((f) => {
          try {
            return window.api.sounds.getFilePath(f)
          } catch {
            return ''
          }
        })
        .filter(Boolean)
      if (paths.length > 0) {
        const folderTarget = activeView === 'board' ? selectedFolderId : null
        void importDroppedPaths(paths, folderTarget)
      }
      return
    }
    gridDrop.handlers.onDrop(e)
  }

  // Favorites view — independently ordered via `favoriteOrder`
  if (activeView === 'favorites') {
    const orderedFavorites = getOrderedFavorites(sounds, favoriteOrder)
    const favorites = isSearching
      ? orderedFavorites.filter(
          (s) =>
            s.name.toLowerCase().includes(trimmedQuery) ||
            (s.keybind && s.keybind.toLowerCase().includes(trimmedQuery))
        )
      : orderedFavorites

    if (favorites.length === 0) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface text-ink-muted">
            <Star className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-ink-primary">
            {isSearching ? 'No matching favorites' : 'No favorites yet'}
          </h3>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-muted">
            {isSearching
              ? `Nothing in Favorites matches "${searchQuery}".`
              : 'Click the star on any sound pad to pin your go-to clips here for one-click access.'}
          </p>
          {isSearching ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="pressable mt-4 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink-primary hover:border-line-strong"
            >
              Clear search
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveView('board')}
              className="pressable mt-4 rounded-xl bg-accent-fill px-4 py-2 text-xs font-medium text-accent-ink hover:bg-accent-hover"
            >
              Go to Soundboard
            </button>
          )}
        </div>
      )
    }

    return (
      <div
        onDragOver={(e) => {
          if (isSearching || !useSoundboardStore.getState().draggingSoundId) return
          e.preventDefault()
          e.dataTransfer.dropEffect = 'move'
        }}
        onDrop={(e) => {
          const dragging = useSoundboardStore.getState().draggingSoundId
          if (isSearching || !dragging) return
          e.preventDefault()
          setDraggingSoundId(null)
          void moveFavorite(dragging, null)
        }}
        className="min-h-full pb-4"
      >
        <div
          className="grid gap-3"
          style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${padMinWidth}, 1fr))` }}
        >
          {favorites.map((sound, i) => (
            <SoundTile
              key={sound.id}
              sound={sound}
              playing={activeSoundIds.has(sound.id)}
              nextSoundId={favorites[i + 1]?.id ?? null}
              padSize={padSize}
              showKeybindBadges={showKeybindBadges}
              draggableEnabled={!isSearching}
              onReorder={(draggingId, beforeId) => void moveFavorite(draggingId, beforeId)}
            />
          ))}
        </div>
      </div>
    )
  }

  // Global search across all sounds when typing in search bar
  if (isSearching) {
    const matchedSounds = sounds.filter(
      (s) =>
        s.name.toLowerCase().includes(trimmedQuery) ||
        (s.keybind && s.keybind.toLowerCase().includes(trimmedQuery))
    )
    if (matchedSounds.length === 0) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface text-ink-muted">
            <SearchX className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-ink-primary">No sounds found</h3>
          <p className="mt-1 text-xs text-ink-muted">
            No sounds in your library match "{searchQuery}".
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="pressable mt-4 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink-primary hover:border-line-strong"
          >
            Clear search
          </button>
        </div>
      )
    }

    return (
      <div className="flex flex-col gap-3">
        <div className="text-xs text-ink-muted">
          Showing {matchedSounds.length} matching {matchedSounds.length === 1 ? 'sound' : 'sounds'}
        </div>
        <div
          className="grid gap-3"
          style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${padMinWidth}, 1fr))` }}
        >
          {matchedSounds.map((sound) => (
            <SoundTile
              key={sound.id}
              sound={sound}
              playing={activeSoundIds.has(sound.id)}
              nextSoundId={null}
              padSize={padSize}
              showKeybindBadges={showKeybindBadges}
              draggableEnabled={false}
            />
          ))}
        </div>
      </div>
    )
  }

  const subfolders = folders.filter((f) => f.parentId === selectedFolderId)
  const directSounds = sounds.filter((s) => s.folderId === selectedFolderId)

  // First-run completely empty library
  if (sounds.length === 0 && folders.length === 0) {
    return (
      <div
        onDragOver={handleContainerDragOver}
        onDragLeave={handleContainerDragLeave}
        onDrop={handleContainerDrop}
        className={`relative flex min-h-full flex-col items-center justify-center rounded-2xl px-6 py-12 text-center transition-colors ${
          fileDragOver ? 'border-2 border-dashed border-accent bg-accent-soft' : ''
        }`}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface text-accent">
          <Upload className="h-6 w-6" strokeWidth={1.75} />
        </div>
        <h2 className="mt-4 text-base font-semibold text-ink-primary">
          Add your first sounds
        </h2>
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink-secondary">
          Drop <span className="font-mono">.mp3</span>, <span className="font-mono">.wav</span>, or{' '}
          <span className="font-mono">.ogg</span> files anywhere here, import a folder, or browse the
          built-in Sound Store.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => void importSounds()}
            className="pressable inline-flex items-center gap-1.5 rounded-xl bg-accent-fill px-4 py-2.5 text-sm font-medium text-accent-ink hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
            <span>Add Audio Files</span>
          </button>
          <button
            type="button"
            onClick={() => void importFolder()}
            className="pressable inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink-primary hover:border-line-strong hover:bg-surface-hover"
          >
            <FolderUp className="h-4 w-4 text-ink-secondary" strokeWidth={1.75} />
            <span>Import Folder</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('store')}
            className="pressable inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink-primary hover:border-line-strong hover:bg-surface-hover"
          >
            <ShoppingBag className="h-4 w-4 text-ink-secondary" strokeWidth={1.75} />
            <span>Browse Sound Store</span>
          </button>
        </div>
        <DiscordQuickTip />
      </div>
    )
  }

  // Empty subfolder
  if (subfolders.length === 0 && directSounds.length === 0) {
    return (
      <div
        onDragOver={handleContainerDragOver}
        onDragLeave={handleContainerDragLeave}
        onDrop={handleContainerDrop}
        className={`flex min-h-full flex-col items-center justify-center rounded-2xl px-6 py-16 text-center transition-colors ${
          fileDragOver ? 'border-2 border-dashed border-accent bg-accent-soft' : ''
        }`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface text-ink-muted">
          <FolderOpen className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <h3 className="mt-4 text-sm font-semibold text-ink-primary">This folder is empty</h3>
        <p className="mt-1 text-xs text-ink-muted">
          Drop audio files here or click Add Sounds to import straight into this folder.
        </p>
        <button
          type="button"
          onClick={() => void importSounds()}
          className="pressable mt-4 inline-flex items-center gap-1.5 rounded-xl bg-accent-fill px-4 py-2 text-xs font-medium text-accent-ink hover:bg-accent-hover"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Add Sounds</span>
        </button>
      </div>
    )
  }

  return (
    <div
      onDragOver={handleContainerDragOver}
      onDragLeave={handleContainerDragLeave}
      onDrop={handleContainerDrop}
      className="relative flex min-h-full flex-col gap-6 pb-4"
    >
      {/* Drag-and-drop OS files overlay */}
      {fileDragOver && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-canvas/80 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-accent bg-surface px-10 py-8 text-center">
            <Upload className="h-8 w-8 text-accent" strokeWidth={1.75} />
            <div className="text-sm font-semibold text-ink-primary">Drop audio files to import</div>
            <div className="text-xs text-ink-muted">WAV, MP3, OGG, FLAC, M4A, Opus</div>
          </div>
        </div>
      )}

      {/* Subfolders section — visually distinct horizontal cards */}
      {subfolders.length > 0 && (
        <section aria-label="Folders" className="flex flex-col gap-2.5">
          {directSounds.length > 0 && (
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Folders
            </h3>
          )}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-2.5">
            {subfolders.map((folder, i) => (
              <FolderTile
                key={folder.id}
                folder={folder}
                nextFolderId={subfolders[i + 1]?.id ?? null}
                itemCount={
                  folders.filter((f) => f.parentId === folder.id).length +
                  sounds.filter((s) => s.folderId === folder.id).length
                }
              />
            ))}
          </div>
        </section>
      )}

      {/* Sound pads section */}
      {directSounds.length > 0 && (
        <section aria-label="Sounds" className="flex flex-col gap-2.5">
          {subfolders.length > 0 && (
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Sounds
            </h3>
          )}
          <div
            className="grid gap-3"
            style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${padMinWidth}, 1fr))` }}
          >
            {directSounds.map((sound, i) => (
              <SoundTile
                key={sound.id}
                sound={sound}
                playing={activeSoundIds.has(sound.id)}
                nextSoundId={directSounds[i + 1]?.id ?? null}
                padSize={padSize}
                showKeybindBadges={showKeybindBadges}
              />
            ))}
            <button
              type="button"
              onClick={() => void importSounds()}
              className="pressable flex min-h-[132px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line-strong text-ink-muted transition-colors hover:border-accent hover:bg-accent-soft/50 hover:text-accent"
            >
              <Plus className="h-5 w-5" strokeWidth={1.75} />
              <span className="text-xs font-medium">Add sound</span>
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
