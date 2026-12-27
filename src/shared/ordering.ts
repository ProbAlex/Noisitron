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

/** Returns currently-favorited sounds sorted by the user's independent `favoriteOrder` list,
 *  gracefully ignoring stale IDs and appending any newly-favorited sounds not yet listed. */
export function getOrderedFavorites(sounds: Sound[], favoriteOrder: string[]): Sound[] {
  const favById = new Map<string, Sound>()
  for (const s of sounds) {
    if (s.favorite) favById.set(s.id, s)
  }

  const ordered: Sound[] = []
  const seen = new Set<string>()
  for (const id of favoriteOrder) {
    if (seen.has(id)) continue
    const sound = favById.get(id)
    if (!sound) continue
    seen.add(id)
    ordered.push(sound)
  }
  for (const s of sounds) {
    if (s.favorite && !seen.has(s.id)) {
      seen.add(s.id)
      ordered.push(s)
    }
  }
  return ordered
}

/** Reorders one favorited sound ID within `favoriteOrder` without changing `sounds` or folders. */
export function moveFavoriteInList(
  sounds: Sound[],
  favoriteOrder: string[],
  id: string,
  beforeId: string | null
): string[] {
  const currentIds = getOrderedFavorites(sounds, favoriteOrder).map((s) => s.id)
  if (!currentIds.includes(id)) return currentIds

  const rest = currentIds.filter((x) => x !== id)
  const beforeIndex = beforeId && beforeId !== id ? rest.indexOf(beforeId) : -1
  if (beforeIndex === -1) return [...rest, id]
  return [...rest.slice(0, beforeIndex), id, ...rest.slice(beforeIndex)]
}
