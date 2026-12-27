import { useState, type DragEvent } from 'react'
import { isFolderDescendantOrSelf } from '@shared/ordering'
import { useSoundboardStore } from '../store/soundboard'

/** Drop target that moves the currently-dragged sound (or folder, when `acceptFolders` is true)
 *  into `folderId` (null = root / Soundboard). Ignores drags from the OS desktop. */
export function useFolderDropTarget(
  folderId: string | null,
  /** true for the grid itself: dropping on empty space within the same folder sends the sound
   *  to the end of it. Folder tiles / sidebar rows leave this off (same-folder drop = no-op). */
  appendWithinSameFolder = false,
  /** true for breadcrumbs / root nav so a nested folder can also be dragged out to an ancestor. */
  acceptFolders = false
): {
  over: boolean
  handlers: {
    onDragOver: (e: DragEvent) => void
    onDragLeave: (e: DragEvent) => void
    onDrop: (e: DragEvent) => void
  }
} {
  const [over, setOver] = useState(false)

  return {
    over,
    handlers: {
      onDragOver: (e) => {
        const { draggingSoundId, draggingFolderId, folders } = useSoundboardStore.getState()
        if (draggingSoundId) {
          e.preventDefault()
          e.stopPropagation()
          e.dataTransfer.dropEffect = 'move'
          setOver(true)
          return
        }
        if (
          acceptFolders &&
          draggingFolderId &&
          !isFolderDescendantOrSelf(folders, folderId, draggingFolderId)
        ) {
          e.preventDefault()
          e.stopPropagation()
          e.dataTransfer.dropEffect = 'move'
          setOver(true)
        }
      },
      onDragLeave: (e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
        setOver(false)
      },
      onDrop: (e) => {
        setOver(false)
        const {
          draggingSoundId,
          draggingFolderId,
          moveSound,
          moveFolder,
          setDraggingSoundId,
          setDraggingFolderId,
          sounds,
          folders
        } = useSoundboardStore.getState()

        if (draggingSoundId) {
          e.preventDefault()
          e.stopPropagation()
          setDraggingSoundId(null)
          const dragged = sounds.find((s) => s.id === draggingSoundId)
          if (dragged && (appendWithinSameFolder || dragged.folderId !== folderId)) {
            void moveSound(draggingSoundId, folderId, null)
          }
          return
        }

        if (
          acceptFolders &&
          draggingFolderId &&
          !isFolderDescendantOrSelf(folders, folderId, draggingFolderId)
        ) {
          e.preventDefault()
          e.stopPropagation()
          setDraggingFolderId(null)
          const dragged = folders.find((f) => f.id === draggingFolderId)
          if (dragged && (appendWithinSameFolder || dragged.parentId !== folderId)) {
            void moveFolder(draggingFolderId, folderId, null)
          }
        }
      }
    }
  }
}
