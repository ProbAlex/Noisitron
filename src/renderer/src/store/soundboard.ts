import { create } from 'zustand'
import type {
  AppPreferencesPatch,
  AudioDevice,
  ClipAudioSource,
  ClipStatus,
  ColorPalette,
  Folder,
  NoiseSuppressionMode,
  PadSizePreference,
  Sound,
  StoreSearchResult,
  ThemePreference,
  VirtualMicStatus
} from '@shared/types'
import {
  DEFAULT_CLIP_DURATION_SECONDS,
  DEFAULT_NOISE_SUPPRESSION_STRENGTH,
  VIRTUAL_MIC_SINK_DESCRIPTION
} from '@shared/types'
import {
  getOrderedFavorites,
  moveFavoriteInList,
  moveFolderInList,
  moveSoundInList
} from '@shared/ordering'
import { soundPlayer } from '../audio/player'
import { findOutputDeviceId } from '../audio/deviceMatch'

const volumeSaveTimers = new Map<string, ReturnType<typeof setTimeout>>()
let toastTimer: ReturnType<typeof setTimeout> | null = null

export type AppView = 'board' | 'favorites' | 'store' | 'settings'
export type SettingsSection = 'audio' | 'clip' | 'playback' | 'appearance' | 'library' | 'general'

export interface AppToast {
  message: string
  soundId?: string
  folderId?: string | null
  tone?: 'default' | 'error' | 'success'
}

interface SoundboardState {
  ready: boolean
  appVersion: string
  errorMessage: string | null

  activeView: AppView
  settingsSection: SettingsSection
  searchQuery: string
  setActiveView: (view: AppView) => void
  openSettings: (section?: SettingsSection) => void
  setSearchQuery: (q: string) => void

  sounds: Sound[]
  folders: Folder[]
  favoriteOrder: string[]
  selectedFolderId: string | null

  sourceDevices: AudioDevice[]
  sinkDevices: AudioDevice[]

  micSourceName: string | null
  noiseSuppression: NoiseSuppressionMode
  noiseSuppressionStrength: number
  headphoneSinkName: string | null
  globalMicVolume: number
  globalHeadphoneVolume: number
  micMuted: boolean
  headphoneMuted: boolean

  micStatus: VirtualMicStatus | null
  activeSoundIds: Set<string>

  clipKeybind: string | null
  clipEnabled: boolean
  clipDurationSeconds: number
  clipSource: ClipAudioSource
  clipStatus: ClipStatus | null
  clipNotifyWhenHidden: boolean

  overlapPlayback: boolean
  stopAllKeybind: string | null
  defaultSoundVolume: number
  confirmDelete: boolean
  closeToTray: boolean
  startMinimized: boolean
  theme: ThemePreference
  colorPalette: ColorPalette
  padSize: PadSizePreference
  showKeybindBadges: boolean

  toast: AppToast | null
  showToast: (toast: AppToast, durationMs?: number) => void
  dismissToast: () => void

  globalShortcutsSupported: boolean

  draggingSoundId: string | null
  setDraggingSoundId: (id: string | null) => void
  moveSound: (id: string, folderId: string | null, beforeId: string | null) => Promise<void>

  draggingFolderId: string | null
  setDraggingFolderId: (id: string | null) => void
  moveFolder: (id: string, parentId: string | null, beforeId: string | null) => Promise<void>
  moveFavorite: (id: string, beforeId: string | null) => Promise<void>

  inspectedSoundId: string | null
  openInspector: (soundId: string) => void
  closeInspector: () => void

  trimSoundId: string | null
  openTrimEditor: (soundId: string) => void
  closeTrimEditor: () => void
  saveTrim: (id: string, bytes: Uint8Array) => Promise<void>

  init: () => Promise<void>
  refreshRouting: () => Promise<void>
  refreshDevices: () => Promise<void>
  reconnectVirtualMic: () => Promise<void>

  importSounds: (folderId?: string | null) => Promise<void>
  importDroppedPaths: (filePaths: string[], folderId?: string | null) => Promise<void>
  importFolder: () => Promise<void>
  createFolder: (name: string) => Promise<void>
  removeSound: (id: string) => Promise<void>
  setSoundVolume: (id: string, volume: number) => void
  toggleFavorite: (id: string) => Promise<void>
  renameSound: (id: string, name: string) => void
  setSoundFolder: (id: string, folderId: string | null) => Promise<void>
  setSoundEmoji: (id: string, emoji: string | null) => Promise<void>
  pickSoundImage: (id: string) => Promise<void>
  clearSoundIcon: (id: string) => Promise<void>
  setSoundKeybind: (id: string, accelerator: string | null) => Promise<{ ok: boolean; error?: string }>

  renameFolder: (id: string, name: string) => Promise<void>
  removeFolder: (id: string) => Promise<void>
  syncFolder: (id: string) => Promise<void>
  selectFolder: (id: string | null) => void

  downloadStoreSound: (result: StoreSearchResult) => Promise<void>

  playSound: (sound: Sound) => Promise<void>
  stopSound: (id: string) => void
  stopAllSounds: () => void

  setMicSourceName: (name: string | null) => Promise<void>
  setNoiseSuppression: (mode: NoiseSuppressionMode) => Promise<void>
  setNoiseSuppressionStrength: (percent: number) => void
  setHeadphoneSinkName: (name: string | null) => Promise<void>
  setGlobalMicVolume: (v: number) => void
  setGlobalHeadphoneVolume: (v: number) => void
  toggleMicMuted: () => void
  toggleHeadphoneMuted: () => void
  setMicInputVolumePercent: (percent: number) => Promise<void>

  setClipKeybind: (accelerator: string | null) => Promise<{ ok: boolean; error?: string }>
  setClipEnabled: (enabled: boolean) => Promise<void>
  setClipDuration: (durationSeconds: number) => Promise<void>
  setClipSource: (source: ClipAudioSource) => Promise<void>
  saveClipNow: () => Promise<void>

  setStopAllKeybind: (accelerator: string | null) => Promise<{ ok: boolean; error?: string }>
  updatePreferences: (patch: AppPreferencesPatch) => Promise<void>
}

export function applyThemeToDocument(theme: ThemePreference): void {
  const resolved =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark'
      : theme
  document.documentElement.dataset.theme = resolved
}

export function applyPaletteToDocument(palette: ColorPalette): void {
  document.documentElement.dataset.palette = palette
}

const VALID_PALETTES: readonly ColorPalette[] = [
  'purple',
  'magic-blue',
  'fire-red',
  'yellow-earth',
  'leaf-mint',
  'orange'
]

function normalizePalette(value: unknown): ColorPalette {
  return VALID_PALETTES.includes(value as ColorPalette) ? (value as ColorPalette) : 'purple'
}

export const useSoundboardStore = create<SoundboardState>((set, get) => ({
  ready: false,
  appVersion: '0.8.0-beta.4',
  errorMessage: null,

  activeView: 'board',
  settingsSection: 'audio',
  searchQuery: '',
  setActiveView: (view) =>
    set((s) => ({
      activeView: view,
      inspectedSoundId: view === 'board' || view === 'favorites' ? s.inspectedSoundId : null
    })),
  openSettings: (section) =>
    set((s) => ({
      activeView: 'settings',
      settingsSection: section ?? s.settingsSection,
      inspectedSoundId: null
    })),
  setSearchQuery: (q) => set({ searchQuery: q }),

  sounds: [],
  folders: [],
  favoriteOrder: [],
  selectedFolderId: null,

  sourceDevices: [],
  sinkDevices: [],

  micSourceName: null,
  noiseSuppression: 'none',
  noiseSuppressionStrength: DEFAULT_NOISE_SUPPRESSION_STRENGTH,
  headphoneSinkName: null,
  globalMicVolume: 1,
  globalHeadphoneVolume: 1,
  micMuted: false,
  headphoneMuted: false,

  micStatus: null,
  activeSoundIds: new Set(),

  clipKeybind: null,
  clipEnabled: false,
  clipDurationSeconds: DEFAULT_CLIP_DURATION_SECONDS,
  clipSource: 'desktop',
  clipStatus: null,
  clipNotifyWhenHidden: true,

  overlapPlayback: true,
  stopAllKeybind: null,
  defaultSoundVolume: 1,
  confirmDelete: true,
  closeToTray: true,
  startMinimized: false,
  theme: 'dark',
  colorPalette: 'purple',
  padSize: 'comfortable',
  showKeybindBadges: true,

  toast: null,
  showToast: (toast, durationMs = 5000) => {
    if (toastTimer) clearTimeout(toastTimer)
    set({ toast })
    toastTimer = setTimeout(() => {
      toastTimer = null
      set({ toast: null })
    }, durationMs)
  },
  dismissToast: () => {
    if (toastTimer) {
      clearTimeout(toastTimer)
      toastTimer = null
    }
    set({ toast: null })
  },

  globalShortcutsSupported: true,

  draggingSoundId: null,
  setDraggingSoundId: (id) => set({ draggingSoundId: id }),
  moveSound: async (id, folderId, beforeId) => {
    set((state) => ({ sounds: moveSoundInList(state.sounds, id, folderId, beforeId) }))
    const sounds = await window.api.sounds.move(id, folderId, beforeId)
    set({ sounds })
  },

  draggingFolderId: null,
  setDraggingFolderId: (id) => set({ draggingFolderId: id }),
  moveFolder: async (id, parentId, beforeId) => {
    set((state) => ({ folders: moveFolderInList(state.folders, id, parentId, beforeId) }))
    const folders = await window.api.folders.move(id, parentId, beforeId)
    set({ folders })
  },
  moveFavorite: async (id, beforeId) => {
    set((state) => ({
      favoriteOrder: moveFavoriteInList(state.sounds, state.favoriteOrder, id, beforeId)
    }))
    const favoriteOrder = await window.api.favorites.move(id, beforeId)
    set({ favoriteOrder })
  },

  inspectedSoundId: null,
  openInspector: (soundId) => set({ inspectedSoundId: soundId }),
  closeInspector: () => set({ inspectedSoundId: null }),

  trimSoundId: null,
  openTrimEditor: (soundId) => {
    get().stopSound(soundId)
    set({ trimSoundId: soundId })
  },
  closeTrimEditor: () => set({ trimSoundId: null }),
  saveTrim: async (id, bytes) => {
    const sounds = await window.api.sounds.trim(id, bytes)
    set({ sounds, trimSoundId: null })
    get().showToast({ message: 'Saved trimmed audio', tone: 'success' }, 3000)
  },

  init: async () => {
    window.api.app.onPlayRequested((soundId) => {
      const sound = get().sounds.find((s) => s.id === soundId)
      if (sound) void get().playSound(sound)
    })

    window.api.playback.onStopAllRequested(() => {
      get().stopAllSounds()
    })

    window.api.app.onLibraryChanged(({ sounds, folders }) => set({ sounds, folders }))

    window.api.virtualMic.onStatusChanged((status) => {
      set({ micStatus: status })
      void get().refreshDevices()
    })

    window.api.clip.onStatusChanged((clipStatus) => set({ clipStatus }))
    window.api.clip.onSaved(({ sound, durationSeconds }) => {
      const sec = Math.max(1, Math.round(durationSeconds))
      get().showToast(
        {
          message: `Saved ${sec}s audio clip to Clips`,
          soundId: sound.id,
          folderId: sound.folderId,
          tone: 'success'
        },
        6500
      )
    })
    window.api.clip.onError((error) => {
      get().showToast({ message: error, tone: 'error' }, 5000)
    })

    soundPlayer.setActiveChangeListener((ids) => set({ activeSoundIds: ids }))

    const mediaQuery = window.matchMedia('(prefers-color-scheme: light)')
    mediaQuery.addEventListener('change', () => {
      if (get().theme === 'system') applyThemeToDocument('system')
    })

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach((t) => t.stop())
    } catch {
      // Non-fatal: device matching still proceeds best-effort.
    }

    navigator.mediaDevices?.addEventListener?.('devicechange', () => {
      void get().refreshDevices()
    })

    const [settings, sourceDevices, sinkDevices, capabilities, clipStatus, appVersion] =
      await Promise.all([
        window.api.settings.get(),
        window.api.devices.listSources(),
        window.api.devices.listSinks(),
        window.api.app.getCapabilities(),
        window.api.clip.status(),
        window.api.app.getVersion()
      ])

    soundPlayer.setGlobalMicVolume(settings.globalMicVolume)
    soundPlayer.setGlobalHeadphoneVolume(settings.globalHeadphoneVolume)

    const theme: ThemePreference =
      settings.theme === 'light' || settings.theme === 'system' ? settings.theme : 'dark'
    const colorPalette = normalizePalette(settings.colorPalette)
    applyThemeToDocument(theme)
    applyPaletteToDocument(colorPalette)

    set({
      appVersion,
      sounds: settings.sounds,
      folders: settings.folders,
      favoriteOrder: Array.isArray(settings.favoriteOrder) ? settings.favoriteOrder : [],
      micSourceName: settings.micSourceName,
      noiseSuppression: settings.noiseSuppression ?? 'none',
      noiseSuppressionStrength: settings.noiseSuppressionStrength ?? DEFAULT_NOISE_SUPPRESSION_STRENGTH,
      headphoneSinkName: settings.headphoneSinkName,
      globalMicVolume: settings.globalMicVolume,
      globalHeadphoneVolume: settings.globalHeadphoneVolume,
      clipKeybind: settings.clipKeybind ?? null,
      clipEnabled: settings.clipEnabled ?? false,
      clipDurationSeconds: settings.clipDurationSeconds ?? DEFAULT_CLIP_DURATION_SECONDS,
      clipSource: settings.clipSource ?? 'desktop',
      clipNotifyWhenHidden: settings.clipNotifyWhenHidden ?? true,
      clipStatus,
      overlapPlayback: settings.overlapPlayback ?? true,
      stopAllKeybind: settings.stopAllKeybind ?? null,
      defaultSoundVolume: settings.defaultSoundVolume ?? 1,
      confirmDelete: settings.confirmDelete ?? true,
      closeToTray: settings.closeToTray ?? true,
      startMinimized: settings.startMinimized ?? false,
      theme,
      colorPalette,
      padSize:
        settings.padSize === 'compact' || settings.padSize === 'large'
          ? settings.padSize
          : 'comfortable',
      showKeybindBadges: settings.showKeybindBadges ?? true,
      sourceDevices,
      sinkDevices,
      globalShortcutsSupported: capabilities.globalShortcuts
    })

    await get().reconnectVirtualMic()
    await get().refreshRouting()
    set({ ready: true })
    void window.api.app.notifyReady()
  },

  refreshRouting: async () => {
    const devices = (await navigator.mediaDevices?.enumerateDevices?.().catch(() => [])) ?? []
    const micSinkId = findOutputDeviceId(devices, VIRTUAL_MIC_SINK_DESCRIPTION)
    soundPlayer.setMicSinkDeviceId(micSinkId)

    const { headphoneSinkName, sinkDevices } = get()
    const headphoneDesc = sinkDevices.find((d) => d.name === headphoneSinkName)?.description ?? null
    const headphoneId = findOutputDeviceId(devices, headphoneDesc)
    soundPlayer.setHeadphoneSinkDeviceId(headphoneId)
  },

  refreshDevices: async () => {
    const [sourceDevices, sinkDevices] = await Promise.all([
      window.api.devices.listSources(),
      window.api.devices.listSinks()
    ])
    set({ sourceDevices, sinkDevices })
    await get().refreshRouting()
  },

  reconnectVirtualMic: async () => {
    try {
      const status = await window.api.virtualMic.create()
      set({ micStatus: status, errorMessage: null })
      await get().refreshRouting()
    } catch (err) {
      set({
        errorMessage:
          err instanceof Error
            ? `Couldn't set up the virtual microphone: ${err.message}`
            : "Couldn't set up the virtual microphone."
      })
    }
  },

  importSounds: async (folderId) => {
    const targetFolder = folderId !== undefined ? folderId : get().selectedFolderId
    const before = get().sounds.length
    const sounds = await window.api.sounds.import(targetFolder)
    set({ sounds })
    const added = sounds.length - before
    if (added > 0) {
      get().showToast({ message: `Added ${added} sound${added === 1 ? '' : 's'}`, tone: 'success' }, 3000)
    }
  },

  importDroppedPaths: async (filePaths, folderId) => {
    const targetFolder = folderId !== undefined ? folderId : get().selectedFolderId
    const before = get().sounds.length
    const sounds = await window.api.sounds.importPaths(filePaths, targetFolder)
    set({ sounds })
    const added = sounds.length - before
    if (added > 0) {
      get().showToast({ message: `Imported ${added} audio file${added === 1 ? '' : 's'}`, tone: 'success' }, 3000)
    }
  },

  importFolder: async () => {
    const parentId = get().selectedFolderId
    const { sounds, folders } = await window.api.sounds.importFolder(parentId)
    set({ sounds, folders })
  },

  createFolder: async (name) => {
    const parentId = get().activeView === 'board' ? get().selectedFolderId : null
    const folders = await window.api.folders.create(name, parentId)
    set({ folders })
  },

  removeSound: async (id) => {
    get().stopSound(id)
    const sounds = await window.api.sounds.remove(id)
    set((s) => ({
      sounds,
      favoriteOrder: s.favoriteOrder.filter((x) => x !== id),
      inspectedSoundId: s.inspectedSoundId === id ? null : s.inspectedSoundId
    }))
  },

  setSoundVolume: (id, volume) => {
    set((state) => ({
      sounds: state.sounds.map((s) => (s.id === id ? { ...s, volume } : s))
    }))
    soundPlayer.updateSoundVolume(id, volume)

    const existing = volumeSaveTimers.get(id)
    if (existing) clearTimeout(existing)
    volumeSaveTimers.set(
      id,
      setTimeout(() => {
        window.api.sounds.setVolume(id, volume)
        volumeSaveTimers.delete(id)
      }, 250)
    )
  },

  toggleFavorite: async (id) => {
    const current = get().sounds.find((s) => s.id === id)
    if (!current) return
    const next = !current.favorite
    set((state) => {
      const sounds = state.sounds.map((s) => (s.id === id ? { ...s, favorite: next } : s))
      const favoriteOrder = next
        ? getOrderedFavorites(sounds, state.favoriteOrder).map((s) => s.id)
        : state.favoriteOrder.filter((x) => x !== id)
      return { sounds, favoriteOrder }
    })
    const result = await window.api.sounds.setFavorite(id, next)
    set({ sounds: result.sounds, favoriteOrder: result.favoriteOrder })
  },

  renameSound: (id, name) => {
    set((state) => ({
      sounds: state.sounds.map((s) => (s.id === id ? { ...s, name } : s))
    }))
    window.api.sounds.rename(id, name).then((sounds) => set({ sounds }))
  },

  setSoundFolder: async (id, folderId) => {
    set((state) => ({
      sounds: state.sounds.map((s) => (s.id === id ? { ...s, folderId } : s))
    }))
    const sounds = await window.api.sounds.setFolder(id, folderId)
    set({ sounds })
  },

  setSoundEmoji: async (id, emoji) => {
    const sounds = await window.api.sounds.setEmoji(id, emoji)
    set({ sounds })
  },

  pickSoundImage: async (id) => {
    const sounds = await window.api.sounds.pickImage(id)
    set({ sounds })
  },

  clearSoundIcon: async (id) => {
    const sounds = await window.api.sounds.clearIcon(id)
    set({ sounds })
  },

  setSoundKeybind: async (id, accelerator) => {
    const result = await window.api.sounds.setKeybind(id, accelerator)
    set({ sounds: result.sounds })
    return { ok: !result.error, error: result.error }
  },

  renameFolder: async (id, name) => {
    set((state) => ({
      folders: state.folders.map((f) => (f.id === id ? { ...f, name } : f))
    }))
    const folders = await window.api.folders.rename(id, name)
    set({ folders })
  },

  removeFolder: async (id) => {
    const parentId = get().folders.find((f) => f.id === id)?.parentId ?? null
    const { sounds, folders } = await window.api.folders.remove(id)
    set((state) => ({
      sounds,
      folders,
      selectedFolderId: state.selectedFolderId === id ? parentId : state.selectedFolderId
    }))
  },

  syncFolder: async (id) => {
    const { sounds, folders } = await window.api.folders.sync(id)
    set({ sounds, folders })
  },

  selectFolder: (id) => set({ selectedFolderId: id, activeView: 'board', searchQuery: '' }),

  downloadStoreSound: async (result) => {
    const { sounds, folders } = await window.api.store.download(result)
    set({ sounds, folders })
    get().showToast({ message: `Added "${result.title}" to Store folder`, tone: 'success' }, 3000)
  },

  playSound: async (sound) => {
    if (!get().overlapPlayback) {
      soundPlayer.stopAll()
    }
    await soundPlayer.play(sound)
  },

  stopSound: (id) => {
    soundPlayer.stopSound(id)
  },

  stopAllSounds: () => {
    soundPlayer.stopAll()
  },

  setMicSourceName: async (name) => {
    set({ micSourceName: name })
    const status = await window.api.virtualMic.setMicSource(name)
    set({ micStatus: status })
  },

  setNoiseSuppression: async (mode) => {
    set({ noiseSuppression: mode })
    const status = await window.api.virtualMic.setNoiseSuppression(mode)
    set({ micStatus: status })
  },

  setNoiseSuppressionStrength: (percent) => {
    set({ noiseSuppressionStrength: percent })
    void window.api.virtualMic.setNoiseSuppressionStrength(percent)
  },

  setHeadphoneSinkName: async (name) => {
    set({ headphoneSinkName: name })
    window.api.settings.setHeadphoneSink(name)
    await get().refreshRouting()
  },

  setGlobalMicVolume: (v) => {
    set({ globalMicVolume: v, micMuted: v === 0 ? get().micMuted : false })
    soundPlayer.setGlobalMicVolume(v)
    window.api.settings.setGlobalMicVolume(v)
  },

  setGlobalHeadphoneVolume: (v) => {
    set({ globalHeadphoneVolume: v, headphoneMuted: v === 0 ? get().headphoneMuted : false })
    soundPlayer.setGlobalHeadphoneVolume(v)
    window.api.settings.setGlobalHeadphoneVolume(v)
  },

  toggleMicMuted: () => {
    const next = !get().micMuted
    set({ micMuted: next })
    soundPlayer.setGlobalMicVolume(next ? 0 : get().globalMicVolume)
  },

  toggleHeadphoneMuted: () => {
    const next = !get().headphoneMuted
    set({ headphoneMuted: next })
    soundPlayer.setGlobalHeadphoneVolume(next ? 0 : get().globalHeadphoneVolume)
  },

  setMicInputVolumePercent: async (percent) => {
    const status = await window.api.virtualMic.setMicVolume(percent)
    set({ micStatus: status })
  },

  setClipKeybind: async (accelerator) => {
    const result = await window.api.clip.setKeybind(accelerator)
    set({ clipKeybind: result.keybind, clipEnabled: result.clipEnabled })
    const clipStatus = await window.api.clip.status()
    set({ clipStatus })
    return { ok: !result.error, error: result.error }
  },

  setClipEnabled: async (enabled) => {
    set({ clipEnabled: enabled })
    const clipStatus = await window.api.clip.setEnabled(enabled)
    set({ clipStatus })
  },

  setClipDuration: async (durationSeconds) => {
    set({ clipDurationSeconds: durationSeconds })
    const clipStatus = await window.api.clip.setDuration(durationSeconds)
    set({ clipStatus })
  },

  setClipSource: async (source) => {
    set({ clipSource: source })
    const clipStatus = await window.api.clip.setSource(source)
    set({ clipStatus })
  },

  saveClipNow: async () => {
    const result = await window.api.clip.saveNow()
    set({ sounds: result.sounds, folders: result.folders })
  },

  setStopAllKeybind: async (accelerator) => {
    const result = await window.api.playback.setStopAllKeybind(accelerator)
    set({ stopAllKeybind: result.keybind })
    return { ok: !result.error, error: result.error }
  },

  updatePreferences: async (patch) => {
    if (patch.theme) applyThemeToDocument(patch.theme)
    if (patch.colorPalette) applyPaletteToDocument(patch.colorPalette)
    set((s) => ({ ...s, ...patch }))
    await window.api.settings.update(patch)
  }
}))
