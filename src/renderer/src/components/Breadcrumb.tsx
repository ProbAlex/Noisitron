import { ChevronRight, LayoutGrid } from 'lucide-react'
import { useSoundboardStore } from '../store/soundboard'
import { folderPath } from '../utils/folders'
import { useFolderDropTarget } from '../utils/dnd'

function Crumb({
  folderId,
  label,
  current,
  isRoot = false
}: {
  folderId: string | null
  label: string
  current: boolean
  isRoot?: boolean
}) {
  const selectFolder = useSoundboardStore((s) => s.selectFolder)
  const drop = useFolderDropTarget(folderId, false, true)

  return (
    <button
      type="button"
      {...drop.handlers}
      onClick={() => selectFolder(folderId)}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm transition-colors ${
        drop.over
          ? 'bg-accent-soft text-ink-primary ring-1 ring-accent'
          : current
            ? 'font-semibold text-ink-primary'
            : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
      }`}
    >
      {isRoot && <LayoutGrid className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />}
      <span className="max-w-[180px] truncate">{label}</span>
    </button>
  )
}

export function Breadcrumb() {
  const folders = useSoundboardStore((s) => s.folders)
  const selectedFolderId = useSoundboardStore((s) => s.selectedFolderId)
  const activeView = useSoundboardStore((s) => s.activeView)

  if (activeView === 'favorites') {
    return (
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-semibold text-ink-primary">Favorites</h2>
      </div>
    )
  }

  const path = folderPath(folders, selectedFolderId)

  return (
    <nav aria-label="Folder path" className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
      <Crumb
        folderId={null}
        label="Soundboard"
        current={selectedFolderId === null}
        isRoot
      />
      {path.map((folder, i) => (
        <span key={folder.id} className="flex shrink-0 items-center gap-0.5">
          <ChevronRight className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
          <Crumb
            folderId={folder.id}
            label={folder.name}
            current={i === path.length - 1}
          />
        </span>
      ))}
    </nav>
  )
}
