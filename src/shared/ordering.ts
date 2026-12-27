import type { Folder, Sound } from './types'

/**
 * Moves one sound to a new folder and/or position. Library order is simply the order of the
 * persisted `sounds` array (each folder shows its own sounds in relative array order), so no
 * extra field is needed in the stored config - libraries from older versions keep working as-is.
 *
 * - `beforeId`: place the sound right before this sound; null/undefined appends it to the end.
 * - `folderId`: the folder the sound ends up in (null = root).
 *
 * Pure, so the renderer (optimistic update) and the main process (persisted update) apply the
 * exact same result.
 */
export function moveSoundInList(
  sounds: Sound[],
  id: string,
  folderId: string | null,
  beforeId: string | null
): Sound[] {
  const moving = sounds.find((s) => s.id === id)
  if (!moving) return sounds

  const rest = sounds.filter((s) => s.id !== id)
  const moved: Sound = { ...moving, folderId }

  const beforeIndex = beforeId && beforeId !== id ? rest.findIndex((s) => s.id === beforeId) : -1
  if (beforeIndex === -1) return [...rest, moved]
  return [...rest.slice(0, beforeIndex), moved, ...rest.slice(beforeIndex)]
}

/** True when `candidateId` is `ancestorId` itself or nested anywhere beneath `ancestorId`. */
export function isFolderDescendantOrSelf(
  folders: Folder[],
  candidateId: string | null,
  ancestorId: string
): boolean {
  if (!candidateId) return false
  const byId = new Map(folders.map((f) => [f.id, f]))
  let current: string | null = candidateId
  const seen = new Set<string>()
  while (current) {
    if (current === ancestorId) return true
    if (seen.has(current)) break
    seen.add(current)
    current = byId.get(current)?.parentId ?? null
  }
  return false
}

/**
 * Moves one folder to a new parent and/or sibling position. Like sounds, folder display order
 * is simply the persisted `folders` array order — zero schema changes needed.
 */
export function moveFolderInList(
  folders: Folder[],
  id: string,
  parentId: string | null,
  beforeId: string | null
): Folder[] {
  const moving = folders.find((f) => f.id === id)
  if (!moving) return folders
  if (isFolderDescendantOrSelf(folders, parentId, id)) return folders

  const rest = folders.filter((f) => f.id !== id)
  const moved: Folder = { ...moving, parentId }

  const beforeIndex = beforeId && beforeId !== id ? rest.findIndex((f) => f.id === beforeId) : -1
  if (beforeIndex === -1) return [...rest, moved]
  return [...rest.slice(0, beforeIndex), moved, ...rest.slice(beforeIndex)]
}
