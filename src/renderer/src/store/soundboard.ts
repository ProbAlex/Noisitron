import { create } from 'zustand'
import type {
  AudioDevice,
  ClipAudioSource,
  ClipStatus,
  Folder,
  NoiseSuppressionMode,
  Sound,
  StoreSearchResult,
  VirtualMicStatus
} from '@shared/types'
import {
  DEFAULT_CLIP_DURATION_SECONDS,
  DEFAULT_NOISE_SUPPRESSION_STRENGTH,
  VIRTUAL_MIC_SINK_DESCRIPTION
} from '@shared/types'
import { moveSoundInList } from '@shared/ordering'
import { soundPlayer } from '../audio/player'
import { findOutputDeviceId } from '../audio/deviceMatch'

const volumeSaveTimers = new Map<string, ReturnType<typeof setTimeout>>()
let clipToastTimer: ReturnType<typeof setTimeout> | null = null

export interface ClipToast {
  message: string
  soundId?: string
  folderId?: string | null
  isError?: boolean
}

interface SoundboardState {
  ready: boolean
  errorMessage: string | null

  sounds: Sound[]
  folders: Folder[]
  selectedFolderId: string | null

  sourceDevices: AudioDevice[]
  sinkDevices: AudioDevice[]

  micSourceName: string | null
  noiseSuppression: NoiseSuppressionMode
  noiseSuppressionStrength: number
  headphoneSinkName: string | null
  globalMicVolume: number
  globalHeadphoneVolume: number

  micStatus: VirtualMicStatus | null
  activeSoundIds: Set<string>

  clipKeybind: string | null
  clipEnabled: boolean
  clipDurationSeconds: number
  clipSource: ClipAudioSource
  clipStatus: ClipStatus | null
  clipToast: ClipToast | null

  globalShortcutsSupported: boolean

  /** id of the sound tile currently being dragged (drag-and-drop reorder / move to folder).
   *  Kept in the store because dataTransfer contents aren't readable during dragover. */
  draggingSoundId: string | null
  setDraggingSoundId: (id: string | null) => void
  moveSound: (id: string, folderId: string | null, beforeId: string | null) => Promise<void>

  contextMenu: { soundId: string; x: number; y: number } | null
  openSoundMenu: (soundId: string, x: number, y: number) => void
  closeSoundMenu: () => void

  trimSoundId: string | null
  openTrimEditor: (soundId: string) => void
  closeTrimEditor: () => void
  saveTrim: (id: string, bytes: Uint8Array) => Promise<void>

  init: () => Promise<void>
  refreshRouting: () => Promise<void>
  refreshDevices: () => Promise<void>
  reconnectVirtualMic: () => Promise<void>

  importSounds: () => Promise<void>
  importFolder: () => Promise<void>
  createFolder: (name: string) => Promise<void>
  removeSound: (id: string) => Promise<void>
  setSoundVolume: (id: string, volume: number) => void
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

  setMicSourceName: (name: string | null) => Promise<void>
  setNoiseSuppression: (mode: NoiseSuppressionMode) => Promise<void>
  setNoiseSuppressionStrength: (percent: number) => void
  setHeadphoneSinkName: (name: string | null) => Promise<void>
  setGlobalMicVolume: (v: number) => void
  setGlobalHeadphoneVolume: (v: number) => void
  setMicInputVolumePercent: (percent: number) => Promise<void>

  setClipKeybind: (accelerator: string | null) => Promise<{ ok: boolean; error?: string }>
  setClipEnabled: (enabled: boolean) => Promise<void>
  setClipDuration: (durationSeconds: number) => Promise<void>
  setClipSource: (source: ClipAudioSource) => Promise<void>
  saveClipNow: () => Promise<void>
  dismissClipToast: () => void
}

export const useSoundboardStore = create<SoundboardState>((set, get) => ({
  ready: false,
  errorMessage: null,

  sounds: [],
  folders: [],
  selectedFolderId: null,

  sourceDevices: [],
  sinkDevices: [],

  micSourceName: null,
  noiseSuppression: 'none',
  noiseSuppressionStrength: DEFAULT_NOISE_SUPPRESSION_STRENGTH,
  headphoneSinkName: null,
  globalMicVolume: 1,
  globalHeadphoneVolume: 1,

  micStatus: null,
  activeSoundIds: new Set(),

  clipKeybind: null,
  clipEnabled: false,
  clipDurationSeconds: DEFAULT_CLIP_DURATION_SECONDS,
  clipSource: 'desktop',
  clipStatus: null,
  clipToast: null,

  globalShortcutsSupported: true,

  draggingSoundId: null,
  setDraggingSoundId: (id) => set({ draggingSoundId: id }),
  moveSound: async (id, folderId, beforeId) => {
    // Optimistic: apply the same pure move the main process will persist.
    set((state) => ({ sounds: moveSoundInList(state.sounds, id, folderId, beforeId) }))
    const sounds = await window.api.sounds.move(id, folderId, beforeId)
    set({ sounds })
  },

  contextMenu: null,
  openSoundMenu: (soundId, x, y) => set({ contextMenu: { soundId, x, y } }),
  closeSoundMenu: () => set({ contextMenu: null }),

  trimSoundId: null,
  openTrimEditor: (soundId) => {
    get().stopSound(soundId)
    set({ trimSoundId: soundId, contextMenu: null })
  },
  closeTrimEditor: () => set({ trimSoundId: null }),
  saveTrim: async (id, bytes) => {
    const sounds = await window.api.sounds.trim(id, bytes)
    set({ sounds, trimSoundId: null })
  },

  init: async () => {
    // Registered first (synchronously, before any await below) so it's already listening
    // by the time `notifyReady()` (called at the very end, once `sounds` is actually
    // populated - see below) tells main it's safe to flush a queued Stream Deck / hotkey
    // play request. Flushing any earlier would deliver it before `get().sounds` has
    // anything in it, silently dropping the request.
    window.api.app.onPlayRequested((soundId) => {
      const sound = get().sounds.find((s) => s.id === soundId)
      if (sound) void get().playSound(sound)
    })

    // Pushed whenever a live-watched folder picks up changes on disk (no relaunch needed).
    window.api.app.onLibraryChanged(({ sounds, folders }) => set({ sounds, folders }))

    // Main pushes a fresh status when the OS default input changes (it has already re-pointed the
    // mic path itself). Refresh the device lists too: a newly plugged-in headset is both a new
    // source and the new default, and Settings needs its name.
    window.api.virtualMic.onStatusChanged((status) => {
      set({ micStatus: status })
      void get().refreshDevices()
    })

    window.api.clip.onStatusChanged((clipStatus) => set({ clipStatus }))
    window.api.clip.onSaved(({ sound, durationSeconds }) => {
      if (clipToastTimer) clearTimeout(clipToastTimer)
      const sec = Math.max(1, Math.round(durationSeconds))
      set({
        clipToast: {
          message: `Saved ${sec}s audio clip`,
          soundId: sound.id,
          folderId: sound.folderId
        }
      })
      clipToastTimer = setTimeout(() => {
        clipToastTimer = null
        set({ clipToast: null })
      }, 6000)
    })
    window.api.clip.onError((error) => {
      if (clipToastTimer) clearTimeout(clipToastTimer)
      set({ clipToast: { message: error, isError: true } })
      clipToastTimer = setTimeout(() => {
        clipToastTimer = null
        set({ clipToast: null })
      }, 5000)
    })

    soundPlayer.setActiveChangeListener((ids) => set({ activeSoundIds: ids }))

    try {
      // Unlocks real device labels for navigator.mediaDevices.enumerateDevices().
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach((t) => t.stop())
    } catch {
      // Non-fatal: output-device labels may be missing, matching falls back to best-effort.
    }

    navigator.mediaDevices.addEventListener('devicechange', () => {
      void get().refreshDevices()
    })

    const [settings, sourceDevices, sinkDevices, capabilities, clipStatus] = await Promise.all([
      window.api.settings.get(),
      window.api.devices.listSources(),
      window.api.devices.listSinks(),
      window.api.app.getCapabilities(),
      window.api.clip.status()
    ])

    soundPlayer.setGlobalMicVolume(settings.globalMicVolume)
    soundPlayer.setGlobalHeadphoneVolume(settings.globalHeadphoneVolume)

    set({
      sounds: settings.sounds,
      folders: settings.folders,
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
      clipStatus,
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
    const devices = await navigator.mediaDevices.enumerateDevices()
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

  importSounds: async () => {
    const sounds = await window.api.sounds.import()
    set({ sounds })
  },

  importFolder: async () => {
    const parentId = get().selectedFolderId
    const { sounds, folders } = await window.api.sounds.importFolder(parentId)
    set({ sounds, folders })
  },

  createFolder: async (name) => {
    const parentId = get().selectedFolderId
    const folders = await window.api.folders.create(name, parentId)
    set({ folders })
  },

  removeSound: async (id) => {
    get().stopSound(id)
    const sounds = await window.api.sounds.remove(id)
    set({ sounds })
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
    // Navigate up to the removed folder's own parent (not always root) if we were inside it -
    // its sounds/subfolders get promoted there too, so that's where they'll actually show up.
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

  selectFolder: (id) => set({ selectedFolderId: id }),

  downloadStoreSound: async (result) => {
    const { sounds, folders } = await window.api.store.download(result)
    set({ sounds, folders })
  },

  playSound: async (sound) => {
    await soundPlayer.play(sound)
  },

  stopSound: (id) => {
    soundPlayer.stopSound(id)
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
    set({ globalMicVolume: v })
    soundPlayer.setGlobalMicVolume(v)
    window.api.settings.setGlobalMicVolume(v)
  },

  setGlobalHeadphoneVolume: (v) => {
    set({ globalHeadphoneVolume: v })
    soundPlayer.setGlobalHeadphoneVolume(v)
    window.api.settings.setGlobalHeadphoneVolume(v)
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

  dismissClipToast: () => {
    if (clipToastTimer) {
      clearTimeout(clipToastTimer)
      clipToastTimer = null
    }
    set({ clipToast: null })
  }
}))
