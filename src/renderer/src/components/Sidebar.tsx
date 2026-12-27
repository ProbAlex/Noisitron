import { useEffect, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Disc,
  Folder as FolderIcon,
  FolderPlus,
  LayoutGrid,
  Mic,
  MicOff,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Settings,
  ShoppingBag,
  Star,
  Sun,
  X
} from 'lucide-react'
import type { Folder } from '@shared/types'
import { useSoundboardStore } from '../store/soundboard'
import { useFolderDropTarget } from '../utils/dnd'
import { BrandMark } from './BrandMark'
import { formatAccelerator } from '../utils/accelerator'
import { COLOR_PALETTES } from '../data/themes'

const COLLAPSED_KEY = 'noisitron.sidebarCollapsed'

function FolderTreeNode({ folder, depth }: { folder: Folder; depth: number }) {
  const allFolders = useSoundboardStore((s) => s.folders)
  const sounds = useSoundboardStore((s) => s.sounds)
  const activeView = useSoundboardStore((s) => s.activeView)
  const selectedFolderId = useSoundboardStore((s) => s.selectedFolderId)
  const selectFolder = useSoundboardStore((s) => s.selectFolder)
  const renameFolder = useSoundboardStore((s) => s.renameFolder)
  const removeFolder = useSoundboardStore((s) => s.removeFolder)
  const syncFolder = useSoundboardStore((s) => s.syncFolder)

  const [expanded, setExpanded] = useState(true)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(folder.name)
  const [syncing, setSyncing] = useState(false)
  const drop = useFolderDropTarget(folder.id)

  useEffect(() => {
    setDraft(folder.name)
  }, [folder.name])

  const children = allFolders.filter((f) => f.parentId === folder.id)
  const selected = activeView === 'board' && selectedFolderId === folder.id
  const count = children.length + sounds.filter((s) => s.folderId === folder.id).length

  function commit(): void {
    setEditing(false)
    const trimmed = draft.trim()
    if (trimmed && trimmed !== folder.name) void renameFolder(folder.id, trimmed)
    else setDraft(folder.name)
  }

  return (
    <div>
      <div
        {...drop.handlers}
        onClick={() => !editing && selectFolder(folder.id)}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
        className={`group flex cursor-pointer items-center gap-1.5 rounded-lg py-1.5 pr-2 text-[13px] transition-colors ${
          drop.over
            ? 'bg-accent-soft text-ink-primary ring-1 ring-accent'
            : selected
              ? 'bg-surface-hover font-medium text-ink-primary'
              : 'text-ink-secondary hover:bg-surface-hover/70 hover:text-ink-primary'
        }`}
      >
        <button
          type="button"
          aria-label={expanded ? 'Collapse folder' : 'Expand folder'}
          onClick={(e) => {
            e.stopPropagation()
            setExpanded((v) => !v)
          }}
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded text-ink-muted hover:text-ink-primary ${
            children.length === 0 ? 'invisible' : ''
          }`}
        >
          {expanded ? (
            <ChevronDown className="h-3 w-3" strokeWidth={2} />
          ) : (
            <ChevronRight className="h-3 w-3" strokeWidth={2} />
          )}
        </button>

        <FolderIcon
          className={`h-3.5 w-3.5 shrink-0 ${selected ? 'text-accent' : 'text-ink-muted'}`}
          strokeWidth={1.75}
        />

        {editing ? (
          <input
            autoFocus
            value={draft}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit()
              if (e.key === 'Escape') {
                setDraft(folder.name)
                setEditing(false)
              }
            }}
            className="min-w-0 flex-1 rounded bg-surface-well px-1.5 py-0.5 text-[13px] text-ink-primary outline-none ring-1 ring-accent"
          />
        ) : (
          <span
            onDoubleClick={(e) => {
              e.stopPropagation()
              setEditing(true)
            }}
            className="min-w-0 flex-1 truncate"
            title="Double-click to rename"
          >
            {folder.name}
          </span>
        )}

        <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-muted group-hover:hidden">
          {count}
        </span>

        <div className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
          {folder.sourcePath && (
            <button
              type="button"
              onClick={async (e) => {
                e.stopPropagation()
                setSyncing(true)
                await syncFolder(folder.id)
                setSyncing(false)
              }}
              disabled={syncing}
              title="Sync from source folder"
              className="flex h-5 w-5 items-center justify-center rounded text-ink-muted hover:bg-surface hover:text-ink-primary"
            >
              <RefreshCw
                className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`}
                strokeWidth={1.75}
              />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              void removeFolder(folder.id)
            }}
            title="Remove folder (keeps its sounds)"
            className="flex h-5 w-5 items-center justify-center rounded text-ink-muted hover:bg-danger-soft hover:text-danger"
          >
            <X className="h-3 w-3" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {expanded &&
        children.map((child) => <FolderTreeNode key={child.id} folder={child} depth={depth + 1} />)}
    </div>
  )
}

export function Sidebar() {
  const sounds = useSoundboardStore((s) => s.sounds)
  const folders = useSoundboardStore((s) => s.folders)
  const activeView = useSoundboardStore((s) => s.activeView)
  const selectedFolderId = useSoundboardStore((s) => s.selectedFolderId)
  const micStatus = useSoundboardStore((s) => s.micStatus)
  const errorMessage = useSoundboardStore((s) => s.errorMessage)
  const clipEnabled = useSoundboardStore((s) => s.clipEnabled)
  const clipKeybind = useSoundboardStore((s) => s.clipKeybind)
  const clipStatus = useSoundboardStore((s) => s.clipStatus)
  const clipDurationSeconds = useSoundboardStore((s) => s.clipDurationSeconds)
  const theme = useSoundboardStore((s) => s.theme)
  const colorPalette = useSoundboardStore((s) => s.colorPalette)
  const updatePreferences = useSoundboardStore((s) => s.updatePreferences)

  const setActiveView = useSoundboardStore((s) => s.setActiveView)
  const openSettings = useSoundboardStore((s) => s.openSettings)
  const selectFolder = useSoundboardStore((s) => s.selectFolder)
  const createFolder = useSoundboardStore((s) => s.createFolder)
  const saveClipNow = useSoundboardStore((s) => s.saveClipNow)
  const rootDrop = useFolderDropTarget(null)

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === 'true'
    } catch {
      return false
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_KEY, String(collapsed))
    } catch {
      // Ignore blocked storage
    }
  }, [collapsed])

  const rootFolders = folders.filter((f) => f.parentId === null)
  const favoritesCount = sounds.filter((s) => s.favorite).length
  const micActive = Boolean(micStatus?.active && !errorMessage)
  const currentPalette = COLOR_PALETTES.find((p) => p.id === colorPalette) ?? COLOR_PALETTES[0]
  const isLight =
    theme === 'light' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: light)').matches)

  function cyclePalette(): void {
    const idx = COLOR_PALETTES.findIndex((p) => p.id === colorPalette)
    const next = COLOR_PALETTES[(idx + 1) % COLOR_PALETTES.length]
    void updatePreferences({ colorPalette: next.id })
  }

  function toggleDarkLight(): void {
    void updatePreferences({ theme: isLight ? 'dark' : 'light' })
  }

  const navItemClass = (active: boolean, highlightDrop = false) =>
    `pressable flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors ${
      highlightDrop
        ? 'bg-accent-soft text-ink-primary ring-1 ring-accent'
        : active
          ? 'bg-surface text-ink-primary ring-1 ring-line'
          : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
    }`

  if (collapsed) {
    return (
      <aside className="flex w-[60px] shrink-0 flex-col items-center justify-between border-r border-line-subtle bg-rail py-3">
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => selectFolder(null)}
            title="Noisitron"
            className="pressable rounded-lg p-1"
          >
            <BrandMark className="h-7 w-7" />
          </button>

          <button
            type="button"
            onClick={() => openSettings('audio')}
            title={micActive ? 'Virtual mic live — Audio settings' : 'Virtual mic offline — Fix in settings'}
            className={`mt-1 flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
              micActive
                ? 'border-live/30 bg-live-soft text-live'
                : 'border-danger/30 bg-danger-soft text-danger'
            }`}
          >
            {micActive ? <Mic className="h-4 w-4" strokeWidth={1.75} /> : <MicOff className="h-4 w-4" strokeWidth={1.75} />}
          </button>

          <div className="my-1 h-px w-7 bg-line-subtle" />

          <button
            type="button"
            {...rootDrop.handlers}
            onClick={() => selectFolder(null)}
            title="Soundboard"
            className={`pressable flex h-9 w-9 items-center justify-center rounded-xl ${
              activeView === 'board'
                ? 'bg-surface text-ink-primary ring-1 ring-line'
                : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
            }`}
          >
            <LayoutGrid className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => setActiveView('favorites')}
            title="Favorites"
            className={`pressable flex h-9 w-9 items-center justify-center rounded-xl ${
              activeView === 'favorites'
                ? 'bg-surface text-ink-primary ring-1 ring-line'
                : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
            }`}
          >
            <Star className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => setActiveView('store')}
            title="Sound Store"
            className={`pressable flex h-9 w-9 items-center justify-center rounded-xl ${
              activeView === 'store'
                ? 'bg-surface text-ink-primary ring-1 ring-line'
                : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
            }`}
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => openSettings()}
            title="Settings"
            className={`pressable flex h-9 w-9 items-center justify-center rounded-xl ${
              activeView === 'settings'
                ? 'bg-surface text-ink-primary ring-1 ring-line'
                : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
            }`}
          >
            <Settings className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={cyclePalette}
            title={`Theme: ${currentPalette.name} (click to switch)`}
            aria-label={`Switch theme (current: ${currentPalette.name})`}
            className="pressable flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-accent hover:border-line-strong"
          >
            <Palette className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => (clipEnabled && clipStatus?.active ? void saveClipNow() : openSettings('clip'))}
            title={
              clipEnabled && clipStatus?.active
                ? `Save last ${clipDurationSeconds}s clip`
                : 'Set up Instant Clip'
            }
            className={`pressable flex h-9 w-9 items-center justify-center rounded-xl border ${
              clipEnabled && clipStatus?.active
                ? 'border-danger/35 bg-danger-soft text-danger hover:border-danger'
                : 'border-line bg-surface text-ink-muted hover:text-ink-primary'
            }`}
          >
            <Disc className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => setCollapsed(false)}
            title="Expand sidebar"
            className="pressable flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
          >
            <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </aside>
    )
  }

  return (
    <aside className="flex w-[236px] shrink-0 flex-col border-r border-line-subtle bg-rail">
      {/* Brand + Collapse */}
      <div className="flex items-center justify-between px-3.5 pb-2.5 pt-3.5">
        <button
          type="button"
          onClick={() => selectFolder(null)}
          className="flex items-center gap-2.5 text-left"
        >
          <BrandMark className="h-7 w-7 shrink-0" />
          <span className="text-[15px] font-semibold tracking-tight text-ink-primary">
            Noisitron
          </span>
        </button>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
          className="pressable flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
        >
          <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Live Virtual Mic Status Pill */}
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={() => openSettings('audio')}
          className={`pressable flex w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition-colors ${
            micActive
              ? 'border-live/25 bg-live-soft text-ink-primary hover:border-live/45'
              : 'border-danger/30 bg-danger-soft text-danger hover:border-danger/50'
          }`}
        >
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${micActive ? 'bg-live' : 'bg-danger'}`}
            aria-hidden
          />
          <span className="min-w-0 flex-1 truncate font-medium">
            {micActive ? 'Virtual mic live' : 'Virtual mic offline'}
          </span>
          {micStatus?.noiseSuppressionActive && (
            <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-secondary">
              NR
            </span>
          )}
        </button>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Main navigation" className="flex flex-col gap-1 px-2.5">
        <button
          type="button"
          {...rootDrop.handlers}
          onClick={() => selectFolder(null)}
          className={navItemClass(activeView === 'board' && selectedFolderId === null, rootDrop.over)}
        >
          <LayoutGrid
            className={`h-4 w-4 shrink-0 ${
              activeView === 'board' && selectedFolderId === null ? 'text-accent' : 'text-ink-muted'
            }`}
            strokeWidth={1.75}
          />
          <span className="flex-1 text-left">Soundboard</span>
          <span className="font-mono text-[11px] tabular-nums text-ink-muted">{sounds.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('favorites')}
          className={navItemClass(activeView === 'favorites')}
        >
          <Star
            className={`h-4 w-4 shrink-0 ${
              activeView === 'favorites' ? 'text-accent' : 'text-ink-muted'
            }`}
            strokeWidth={1.75}
          />
          <span className="flex-1 text-left">Favorites</span>
          {favoritesCount > 0 && (
            <span className="font-mono text-[11px] tabular-nums text-ink-muted">
              {favoritesCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveView('store')}
          className={navItemClass(activeView === 'store')}
        >
          <ShoppingBag
            className={`h-4 w-4 shrink-0 ${
              activeView === 'store' ? 'text-accent' : 'text-ink-muted'
            }`}
            strokeWidth={1.75}
          />
          <span className="flex-1 text-left">Sound Store</span>
        </button>

        <button
          type="button"
          onClick={() => openSettings()}
          className={navItemClass(activeView === 'settings')}
        >
          <Settings
            className={`h-4 w-4 shrink-0 ${
              activeView === 'settings' ? 'text-accent' : 'text-ink-muted'
            }`}
            strokeWidth={1.75}
          />
          <span className="flex-1 text-left">Settings</span>
        </button>
      </nav>

      {/* Folders Tree */}
      <div className="mt-4 flex min-h-0 flex-1 flex-col border-t border-line-subtle px-2.5 pt-3">
        <div className="mb-1.5 flex items-center justify-between px-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Folders
          </span>
          <button
            type="button"
            onClick={() => void createFolder('New folder')}
            title="New folder"
            aria-label="Create new folder"
            className="pressable flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
          >
            <FolderPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-0.5 overflow-y-auto pb-2">
          {rootFolders.length === 0 ? (
            <p className="px-2 py-2 text-xs text-ink-muted">No folders yet.</p>
          ) : (
            rootFolders.map((folder) => <FolderTreeNode key={folder.id} folder={folder} depth={0} />)
          )}
        </div>
      </div>

      {/* Sidebar Theme Selector */}
      <div className="border-t border-line-subtle px-3 py-2.5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-medium text-ink-muted">
            Theme · <span className="text-ink-secondary">{currentPalette.name}</span>
          </span>
          <button
            type="button"
            onClick={toggleDarkLight}
            title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
            className="pressable flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
          >
            {isLight ? (
              <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </button>
        </div>
        <div className="flex items-center justify-between gap-1.5" role="radiogroup" aria-label="Color theme">
          {COLOR_PALETTES.map((p) => {
            const active = p.id === colorPalette
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={active}
                title={p.name}
                aria-label={p.name}
                onClick={() => void updatePreferences({ colorPalette: p.id })}
                className={`pressable flex h-6 w-6 items-center justify-center rounded-full transition-transform ${
                  active
                    ? 'scale-110 ring-2 ring-ink-primary ring-offset-2 ring-offset-rail'
                    : 'opacity-80 hover:scale-105 hover:opacity-100'
                }`}
                style={{ backgroundColor: p.swatch }}
              />
            )
          })}
        </div>
      </div>

      {/* Bottom Instant Clip Quick Action */}
      <div className="border-t border-line-subtle p-2.5">
        {clipEnabled && clipStatus?.active ? (
          <button
            type="button"
            onClick={() => void saveClipNow()}
            className="pressable flex w-full items-center gap-2.5 rounded-xl border border-danger/30 bg-danger-soft px-3 py-2 text-left transition-colors hover:border-danger/55"
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-danger" aria-hidden />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-ink-primary">
                Save {clipDurationSeconds}s clip
              </div>
              <div className="truncate font-mono text-[10px] text-ink-secondary">
                {clipKeybind ? formatAccelerator(clipKeybind) : 'Click to capture'}
              </div>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openSettings('clip')}
            className="pressable flex w-full items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2 text-left transition-colors hover:border-line-strong hover:bg-surface-hover"
          >
            <Disc className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-ink-primary">Instant Clip</div>
              <div className="text-[11px] text-ink-muted">Set up audio clipping</div>
            </div>
          </button>
        )}
      </div>
    </aside>
  )
}
