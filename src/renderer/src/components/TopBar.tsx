import { useEffect, useRef } from 'react'
import { FolderUp, Plus, Search, X } from 'lucide-react'
import { useSoundboardStore } from '../store/soundboard'
import { Breadcrumb } from './Breadcrumb'

export function TopBar() {
  const searchQuery = useSoundboardStore((s) => s.searchQuery)
  const setSearchQuery = useSoundboardStore((s) => s.setSearchQuery)
  const importSounds = useSoundboardStore((s) => s.importSounds)
  const importFolder = useSoundboardStore((s) => s.importFolder)
  const activeView = useSoundboardStore((s) => s.activeView)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent): void {
      const target = e.target as HTMLElement | null
      const inInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable
      if ((e.key === '/' && !inInput) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line-subtle bg-canvas px-5">
      <div className="min-w-0 flex-1">
        <Breadcrumb />
      </div>

      {/* Instant Search */}
      <div className="relative w-56 sm:w-64">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
          strokeWidth={1.75}
        />
        <input
          ref={inputRef}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search sounds…"
          aria-label="Search sounds"
          className="h-9 w-full rounded-xl border border-line bg-surface-well pl-8 pr-8 text-[13px] text-ink-primary placeholder:text-ink-muted outline-none transition-colors focus:border-accent"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted hover:text-ink-primary"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
            /
          </kbd>
        )}
      </div>

      {/* Library Actions */}
      {activeView === 'board' && (
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void importFolder()}
            className="pressable inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[13px] font-medium text-ink-secondary hover:border-line-strong hover:bg-surface-hover hover:text-ink-primary"
          >
            <FolderUp className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Folder</span>
          </button>
          <button
            type="button"
            onClick={() => void importSounds()}
            className="pressable inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent-fill px-3.5 text-[13px] font-medium text-accent-ink hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
            <span>Add Sounds</span>
          </button>
        </div>
      )}
    </header>
  )
}
