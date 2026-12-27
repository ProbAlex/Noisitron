import { useEffect, useState, type DragEvent } from 'react'
import { ChevronRight, Folder as FolderIcon, RefreshCw, X } from 'lucide-react'
import type { Folder } from '@shared/types'
import { isFolderDescendantOrSelf } from '@shared/ordering'
import { useSoundboardStore } from '../store/soundboard'
import { useFolderDropTarget } from '../utils/dnd'

interface FolderTileProps {
  folder: Folder
  itemCount: number
  /** id of the sibling folder right after this one, or null if last — turns "dropped on my right
   *  half" into an insert position, matching SoundTile reordering. */
  nextFolderId: string | null
}

export function FolderTile({ folder, itemCount, nextFolderId }: FolderTileProps) {
  const selectFolder = useSoundboardStore((s) => s.selectFolder)
  const renameFolder = useSoundboardStore((s) => s.renameFolder)
  const removeFolder = useSoundboardStore((s) => s.removeFolder)
  const syncFolder = useSoundboardStore((s) => s.syncFolder)
  const moveFolder = useSoundboardStore((s) => s.moveFolder)
  const setDraggingFolderId = useSoundboardStore((s) => s.setDraggingFolderId)
  const isDragging = useSoundboardStore((s) => s.draggingFolderId === folder.id)

  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(folder.name)
  const [syncing, setSyncing] = useState(false)
  const [dropSide, setDropSide] = useState<'before' | 'after' | null>(null)
  const soundDrop = useFolderDropTarget(folder.id)

  useEffect(() => {
    setDraft(folder.name)
  }, [folder.name])

  function commit(): void {
    setEditing(false)
    const trimmed = draft.trim()
    if (trimmed && trimmed !== folder.name) void renameFolder(folder.id, trimmed)
    else setDraft(folder.name)
  }

  function sideOf(e: DragEvent): 'before' | 'after' {
    const rect = e.currentTarget.getBoundingClientRect()
    return e.clientX < rect.left + rect.width / 2 ? 'before' : 'after'
  }

  function onDragOver(e: DragEvent): void {
    const { draggingFolderId, folders } = useSoundboardStore.getState()
    if (draggingFolderId) {
      if (
        draggingFolderId === folder.id ||
        isFolderDescendantOrSelf(folders, folder.parentId, draggingFolderId)
      ) {
        setDropSide(null)
        return
      }
      e.preventDefault()
      e.stopPropagation()
      e.dataTransfer.dropEffect = 'move'
      setDropSide(sideOf(e))
      return
    }
    soundDrop.handlers.onDragOver(e)
  }

  function onDragLeave(e: DragEvent): void {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropSide(null)
    soundDrop.handlers.onDragLeave(e)
  }

  function onDrop(e: DragEvent): void {
    const { draggingFolderId, folders } = useSoundboardStore.getState()
    const side = sideOf(e)
    setDropSide(null)
    if (draggingFolderId) {
      e.preventDefault()
      e.stopPropagation()
      setDraggingFolderId(null)
      if (
        draggingFolderId === folder.id ||
        isFolderDescendantOrSelf(folders, folder.parentId, draggingFolderId)
      ) {
        return
      }
      const beforeId = side === 'before' ? folder.id : nextFolderId
      if (beforeId === draggingFolderId) return
      void moveFolder(draggingFolderId, folder.parentId, beforeId)
      return
    }
    soundDrop.handlers.onDrop(e)
  }

  return (
    <div
      role="button"
      tabIndex={0}
      draggable={!editing}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', folder.name)
        setDraggingFolderId(folder.id)
      }}
      onDragEnd={() => {
        setDraggingFolderId(null)
        setDropSide(null)
      }}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={() => !editing && selectFolder(folder.id)}
      onKeyDown={(e) => {
        if (editing) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          selectFolder(folder.id)
        }
      }}
      className={`pressable group relative flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
        isDragging ? 'opacity-40' : ''
      } ${
        soundDrop.over
          ? 'border-accent bg-accent-soft'
          : 'border-line bg-surface hover:border-line-strong hover:bg-surface-hover'
      }`}
    >
      {dropSide && (
        <span
          className={`pointer-events-none absolute -bottom-1 -top-1 z-10 w-1 rounded-full bg-accent ${
            dropSide === 'before' ? '-left-1.5' : '-right-1.5'
          }`}
        />
      )}

      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-well text-accent">
        <FolderIcon className="h-5 w-5" strokeWidth={1.75} />
      </div>

      <div className="min-w-0 flex-1">
        {editing ? (
          <input
            autoFocus
            value={draft}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              e.stopPropagation()
              if (e.key === 'Enter') commit()
              if (e.key === 'Escape') {
                setDraft(folder.name)
                setEditing(false)
              }
            }}
            className="w-full rounded bg-surface-well px-1.5 py-0.5 text-sm font-medium text-ink-primary outline-none ring-1 ring-accent"
          />
        ) : (
          <div
            onDoubleClick={(e) => {
              e.stopPropagation()
              setEditing(true)
            }}
            className="truncate text-sm font-medium text-ink-primary"
            title="Click to open · Drag to reorder · Double-click to rename"
          >
            {folder.name}
          </div>
        )}
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
          <span className="font-mono tabular-nums">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </span>
          {folder.sourcePath && <span>· Synced</span>}
        </div>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className="flex shrink-0 items-center gap-0.5"
      >
        {folder.sourcePath && (
          <button
            type="button"
            onClick={async () => {
              setSyncing(true)
              await syncFolder(folder.id)
              setSyncing(false)
            }}
            disabled={syncing}
            title="Sync from source folder"
            className="hidden h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-well hover:text-ink-primary group-hover:flex"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          </button>
        )}
        <button
          type="button"
          onClick={() => void removeFolder(folder.id)}
          title="Remove folder (keeps its contents)"
          className="hidden h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger group-hover:flex"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
        <ChevronRight
          className="h-4 w-4 text-ink-muted group-hover:hidden"
          strokeWidth={1.75}
        />
      </div>
    </div>
  )
}
