import { contextBridge, ipcRenderer, webUtils } from 'electron'
import type {
  AppPreferencesPatch,
  AudioDevice,
  ClipAudioSource,
  ClipSavedEvent,
  ClipStatus,
  Folder,
  NoiseSuppressionMode,
  SaveClipResult,
  SetClipKeybindResult,
  SetGlobalKeybindResult,
  Settings,
  Sound,
  VirtualMicStatus,
  SetKeybindResult,
  StoreSearchResult
} from '../shared/types'

const api = {
  devices: {
    listSources: (): Promise<AudioDevice[]> => ipcRenderer.invoke('devices:listSources'),
    listSinks: (): Promise<AudioDevice[]> => ipcRenderer.invoke('devices:listSinks')
  },
  virtualMic: {
    status: (): Promise<VirtualMicStatus> => ipcRenderer.invoke('virtualMic:status'),
    create: (): Promise<VirtualMicStatus> => ipcRenderer.invoke('virtualMic:create'),
    destroy: (): Promise<void> => ipcRenderer.invoke('virtualMic:destroy'),
    setMicSource: (sourceName: string | null): Promise<VirtualMicStatus> =>
      ipcRenderer.invoke('virtualMic:setMicSource', sourceName),
    setMicVolume: (percent: number): Promise<VirtualMicStatus> =>
      ipcRenderer.invoke('virtualMic:setMicVolume', percent),
    setNoiseSuppression: (mode: NoiseSuppressionMode): Promise<VirtualMicStatus> =>
      ipcRenderer.invoke('virtualMic:setNoiseSuppression', mode),
    setNoiseSuppressionStrength: (percent: number): Promise<void> =>
      ipcRenderer.invoke('virtualMic:setNoiseSuppressionStrength', percent),
    onStatusChanged: (callback: (status: VirtualMicStatus) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, status: VirtualMicStatus): void => callback(status)
      ipcRenderer.on('virtualMic:statusChanged', listener)
      return () => ipcRenderer.removeListener('virtualMic:statusChanged', listener)
    }
  },
  settings: {
    get: (): Promise<Settings> => ipcRenderer.invoke('settings:get'),
    update: (patch: AppPreferencesPatch): Promise<Settings> =>
      ipcRenderer.invoke('settings:update', patch),
    setHeadphoneSink: (sinkName: string | null): Promise<void> =>
      ipcRenderer.invoke('settings:setHeadphoneSink', sinkName),
    setGlobalMicVolume: (v: number): Promise<void> =>
      ipcRenderer.invoke('settings:setGlobalMicVolume', v),
    setGlobalHeadphoneVolume: (v: number): Promise<void> =>
      ipcRenderer.invoke('settings:setGlobalHeadphoneVolume', v)
  },
  sounds: {
    import: (folderId?: string | null): Promise<Sound[]> =>
      ipcRenderer.invoke('sounds:import', folderId ?? null),
    importPaths: (filePaths: string[], folderId?: string | null): Promise<Sound[]> =>
      ipcRenderer.invoke('sounds:importPaths', filePaths, folderId ?? null),
    getFilePath: (file: File): string => webUtils.getPathForFile(file),
    importFolder: (parentId: string | null): Promise<{ sounds: Sound[]; folders: Folder[] }> =>
      ipcRenderer.invoke('sounds:importFolder', parentId),
    remove: (id: string): Promise<Sound[]> => ipcRenderer.invoke('sounds:remove', id),
    setVolume: (id: string, volume: number): Promise<Sound[]> =>
      ipcRenderer.invoke('sounds:setVolume', id, volume),
    setFavorite: (id: string, favorite: boolean): Promise<{ sounds: Sound[]; favoriteOrder: string[] }> =>
      ipcRenderer.invoke('sounds:setFavorite', id, favorite),
    rename: (id: string, name: string): Promise<Sound[]> =>
      ipcRenderer.invoke('sounds:rename', id, name),
    setFolder: (id: string, folderId: string | null): Promise<Sound[]> =>
      ipcRenderer.invoke('sounds:setFolder', id, folderId),
    move: (id: string, folderId: string | null, beforeId: string | null): Promise<Sound[]> =>
      ipcRenderer.invoke('sounds:move', id, folderId, beforeId),
    setEmoji: (id: string, emoji: string | null): Promise<Sound[]> =>
      ipcRenderer.invoke('sounds:setEmoji', id, emoji),
    pickImage: (id: string): Promise<Sound[]> => ipcRenderer.invoke('sounds:pickImage', id),
    clearIcon: (id: string): Promise<Sound[]> => ipcRenderer.invoke('sounds:clearIcon', id),
    setKeybind: (id: string, accelerator: string | null): Promise<SetKeybindResult> =>
      ipcRenderer.invoke('sounds:setKeybind', id, accelerator),
    readFile: (filePath: string): Promise<Uint8Array> =>
      ipcRenderer.invoke('sounds:readFile', filePath),
    readIcon: (filePath: string): Promise<Uint8Array> =>
      ipcRenderer.invoke('sounds:readIcon', filePath),
    trim: (id: string, bytes: Uint8Array): Promise<Sound[]> =>
      ipcRenderer.invoke('sounds:trim', id, bytes)
  },
  favorites: {
    move: (id: string, beforeId: string | null): Promise<string[]> =>
      ipcRenderer.invoke('favorites:move', id, beforeId)
  },
  folders: {
    create: (name: string, parentId: string | null): Promise<Folder[]> =>
      ipcRenderer.invoke('folders:create', name, parentId),
    rename: (id: string, name: string): Promise<Folder[]> =>
      ipcRenderer.invoke('folders:rename', id, name),
    move: (id: string, parentId: string | null, beforeId: string | null): Promise<Folder[]> =>
      ipcRenderer.invoke('folders:move', id, parentId, beforeId),
    remove: (id: string): Promise<{ sounds: Sound[]; folders: Folder[] }> =>
      ipcRenderer.invoke('folders:remove', id),
    sync: (id: string): Promise<{ sounds: Sound[]; folders: Folder[] }> =>
      ipcRenderer.invoke('folders:sync', id)
  },
  store: {
    search: (query: string): Promise<StoreSearchResult[]> => ipcRenderer.invoke('store:search', query),
    preview: (mp3Path: string): Promise<Uint8Array> => ipcRenderer.invoke('store:preview', mp3Path),
    download: (result: StoreSearchResult): Promise<{ sounds: Sound[]; folders: Folder[]; sound: Sound }> =>
      ipcRenderer.invoke('store:download', result)
  },
  clip: {
    status: (): Promise<ClipStatus> => ipcRenderer.invoke('clip:status'),
    setKeybind: (accelerator: string | null): Promise<SetClipKeybindResult> =>
      ipcRenderer.invoke('clip:setKeybind', accelerator),
    setEnabled: (enabled: boolean): Promise<ClipStatus> =>
      ipcRenderer.invoke('clip:setEnabled', enabled),
    setDuration: (durationSeconds: number): Promise<ClipStatus> =>
      ipcRenderer.invoke('clip:setDuration', durationSeconds),
    setSource: (source: ClipAudioSource): Promise<ClipStatus> =>
      ipcRenderer.invoke('clip:setSource', source),
    saveNow: (): Promise<SaveClipResult> => ipcRenderer.invoke('clip:saveNow'),
    onStatusChanged: (callback: (status: ClipStatus) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, status: ClipStatus): void => callback(status)
      ipcRenderer.on('clip:statusChanged', listener)
      return () => ipcRenderer.removeListener('clip:statusChanged', listener)
    },
    onSaved: (callback: (event: ClipSavedEvent) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, event: ClipSavedEvent): void => callback(event)
      ipcRenderer.on('clip:saved', listener)
      return () => ipcRenderer.removeListener('clip:saved', listener)
    },
    onError: (callback: (error: string) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, error: string): void => callback(error)
      ipcRenderer.on('clip:error', listener)
      return () => ipcRenderer.removeListener('clip:error', listener)
    }
  },
  playback: {
    setStopAllKeybind: (accelerator: string | null): Promise<SetGlobalKeybindResult> =>
      ipcRenderer.invoke('playback:setStopAllKeybind', accelerator),
    onStopAllRequested: (callback: () => void): (() => void) => {
      const listener = (): void => callback()
      ipcRenderer.on('sounds:stopAllRequested', listener)
      return () => ipcRenderer.removeListener('sounds:stopAllRequested', listener)
    }
  },
  app: {
    getExecPath: (): Promise<string> => ipcRenderer.invoke('app:getExecPath'),
    getVersion: (): Promise<string> => ipcRenderer.invoke('app:getVersion'),
    getCapabilities: (): Promise<{ globalShortcuts: boolean }> =>
      ipcRenderer.invoke('app:getCapabilities'),
    openSoundsFolder: (): Promise<void> => ipcRenderer.invoke('app:openSoundsFolder'),
    openConfigFolder: (): Promise<void> => ipcRenderer.invoke('app:openConfigFolder'),
    copyToClipboard: (text: string): Promise<void> => ipcRenderer.invoke('app:copyToClipboard', text),
    quit: (): Promise<void> => ipcRenderer.invoke('app:quit'),
    notifyReady: (): Promise<void> => ipcRenderer.invoke('app:notifyReady'),
    onPlayRequested: (callback: (soundId: string) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, soundId: string): void => callback(soundId)
      ipcRenderer.on('sounds:playRequested', listener)
      return () => ipcRenderer.removeListener('sounds:playRequested', listener)
    },
    onLibraryChanged: (callback: (data: { sounds: Sound[]; folders: Folder[] }) => void): (() => void) => {
      const listener = (
        _event: Electron.IpcRendererEvent,
        data: { sounds: Sound[]; folders: Folder[] }
      ): void => callback(data)
      ipcRenderer.on('library:changed', listener)
      return () => ipcRenderer.removeListener('library:changed', listener)
    }
  }
}

export type Api = typeof api

contextBridge.exposeInMainWorld('api', api)
