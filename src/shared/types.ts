/** device.description set on the null-sink; used by the renderer to match it
 *  against navigator.mediaDevices output labels so it can be selected as a
 *  Web Audio / <audio> sink target. */
export const VIRTUAL_MIC_SINK_DESCRIPTION = 'Noisitron_Virtual_Mic'

/** How the microphone is cleaned up before it's mixed into the virtual mic.
 *  - none:  straight PulseAudio/PipeWire loopback, no processing.
 *  - local: processed on this machine (RNNoise running in the main process), nothing leaves the device.
 *  - local-light: same model, but keeps more of the original voice while you're speaking, so it
 *    sounds more natural and cuts soft consonants / word endings less, at the cost of leaving a
 *    little more noise in. */
export type NoiseSuppressionMode = 'none' | 'local' | 'local-light'

/** Default for the noise suppression "Strength" slider (percent of processed signal in the mix). */
export const DEFAULT_NOISE_SUPPRESSION_STRENGTH = 75

/** What audio is captured by the rolling instant-clip buffer.
 *  - desktop: system/headphone output monitor (what you hear — Discord friends, game audio, etc.)
 *  - mic: your microphone only
 *  - both: desktop output mixed with your microphone */
export type ClipAudioSource = 'desktop' | 'mic' | 'both'

export type ThemePreference = 'dark' | 'light' | 'system'
export type ColorPalette =
  | 'purple'
  | 'magic-blue'
  | 'fire-red'
  | 'yellow-earth'
  | 'leaf-mint'
  | 'orange'
export type PadSizePreference = 'compact' | 'comfortable' | 'large'

export const DEFAULT_CLIP_DURATION_SECONDS = 30
export const CLIP_DURATION_OPTIONS = [10, 15, 30, 60] as const

export interface ClipStatus {
  /** true while the rolling audio buffer is actively capturing */
  active: boolean
  /** configured maximum duration in seconds */
  durationSeconds: number
  /** why capture isn't running even though it's enabled, or null */
  error: string | null
}

export interface ClipSavedEvent {
  sound: Sound
  durationSeconds: number
}

export interface SetClipKeybindResult {
  keybind: string | null
  clipEnabled: boolean
  error?: string
}

export interface SetGlobalKeybindResult {
  keybind: string | null
  error?: string
}

export interface SaveClipResult {
  sounds: Sound[]
  folders: Folder[]
  sound?: Sound
  durationSeconds?: number
  error?: string
}

export interface AudioDevice {
  /** pactl/pipewire node name, e.g. alsa_input.pci-..._Mic1__source */
  name: string
  /** human readable device.description */
  description: string
  index: number
}

export interface VirtualMicStatus {
  active: boolean
  /** name of the null-sink the soundboard routes audio into */
  sinkName: string
  /** name of the standalone virtual microphone source Discord (or any app) should select as input */
  monitorSourceName: string
  /** the input currently feeding the virtual mic (through the pactl loopback, or through the
   *  noise-suppression pipe); null when there is no usable mic. */
  micSourceName: string | null
  micLoopbackVolumePercent: number
  /** the system's current default input, when it's usable as a mic (never our own virtual mic
   *  or a monitor source); null if there isn't one. Used when no mic is explicitly selected. */
  defaultSourceName: string | null
  /** true while the on-device denoiser is actually processing the mic. */
  noiseSuppressionActive: boolean
  /** why local noise suppression isn't running even though it's selected (the mic is then passed
   *  through unprocessed instead), or null. */
  noiseSuppressionError: string | null
}

export interface Sound {
  id: string
  name: string
  /** absolute path under userData/sounds where the imported file was copied */
  filePath: string
  /** original file extension, lowercase, no dot */
  ext: string
  /** 0 - 1.5, per-sound gain applied on top of the global bus volumes */
  volume: number
  /** id of the Folder this sound is grouped under, or null for ungrouped */
  folderId: string | null
  /** emoji shown on the tile; mutually exclusive with imagePath */
  emoji: string | null
  /** absolute path under userData/icons to a custom thumbnail; mutually exclusive with emoji */
  imagePath: string | null
  /** Electron accelerator string (e.g. "Control+Alt+F1") that triggers this sound system-wide */
  keybind: string | null
  /** absolute path of the original file this was copied from, if imported via a folder or
   *  file picker; used to detect "already imported" when re-syncing a folder. Null for sounds
   *  that predate this field. */
  sourcePath: string | null
  /** pinned to Favorites for one-click access */
  favorite?: boolean
}

export interface Folder {
  id: string
  name: string
  /** absolute path of the directory this folder was imported from, if any; re-syncing
   *  requires this. Null for folders that predate this field. */
  sourcePath: string | null
  /** id of the Folder this one is nested under, or null for a top-level folder. */
  parentId: string | null
}

export interface Settings {
  sounds: Sound[]
  folders: Folder[]
  /** independent display order of favorited sound IDs inside the Favorites view */
  favoriteOrder: string[]
  /** explicitly chosen microphone; null means "System default" (follows the OS default input). */
  micSourceName: string | null
  noiseSuppression: NoiseSuppressionMode
  /** 0-100: how much of the processed signal is mixed in (the rest is the untouched mic). */
  noiseSuppressionStrength: number
  headphoneSinkName: string | null
  globalMicVolume: number
  globalHeadphoneVolume: number
  /** id of the auto-created "Store" folder downloads land in; tracked by id (not name) so
   *  renaming that folder doesn't orphan future downloads. Null until the first download. */
  storeFolderId: string | null
  /** global accelerator to save an instant audio clip of what just happened, or null */
  clipKeybind: string | null
  /** whether the rolling audio clip buffer is active; auto-enabled when a clip keybind is set */
  clipEnabled: boolean
  /** rolling instant-clip buffer length in seconds */
  clipDurationSeconds: number
  /** which audio source(s) the instant-clip buffer captures */
  clipSource: ClipAudioSource
  /** id of the auto-created "Clips" folder saved clips land in; tracked by id (not name) so
   *  renaming that folder doesn't orphan future clips. Null until the first clip is saved. */
  clipsFolderId: string | null
  /** show a desktop notification when an audio clip is saved while the window is hidden */
  clipNotifyWhenHidden: boolean
  /** allow multiple sounds to play at the same time (false = playing a new sound stops others) */
  overlapPlayback: boolean
  /** global accelerator to immediately stop all playing sounds, or null */
  stopAllKeybind: string | null
  /** initial volume (0 - 1.5) applied to newly imported or downloaded sounds */
  defaultSoundVolume: number
  /** require a confirmation click before deleting a sound */
  confirmDelete: boolean
  /** closing the window minimizes to system tray instead of quitting */
  closeToTray: boolean
  /** start minimized to system tray when launched */
  startMinimized: boolean
  /** color theme preference */
  theme: ThemePreference
  /** accent & studio color palette */
  colorPalette: ColorPalette
  /** sound pad grid density */
  padSize: PadSizePreference
  /** display keybind chips on sound pads */
  showKeybindBadges: boolean
  /** app version that last opened this config; when it differs on launch, the config is
   *  backed up before any migration runs. Null for configs from before this was tracked. */
  lastRunVersion: string | null
}

export type AppPreferencesPatch = Partial<
  Pick<
    Settings,
    | 'clipNotifyWhenHidden'
    | 'overlapPlayback'
    | 'defaultSoundVolume'
    | 'confirmDelete'
    | 'closeToTray'
    | 'startMinimized'
    | 'theme'
    | 'colorPalette'
    | 'padSize'
    | 'showKeybindBadges'
  >
>

export const DEFAULT_SETTINGS: Settings = {
  sounds: [],
  folders: [],
  favoriteOrder: [],
  micSourceName: null,
  noiseSuppression: 'none',
  noiseSuppressionStrength: DEFAULT_NOISE_SUPPRESSION_STRENGTH,
  headphoneSinkName: null,
  globalMicVolume: 1,
  globalHeadphoneVolume: 1,
  storeFolderId: null,
  clipKeybind: null,
  clipEnabled: false,
  clipDurationSeconds: DEFAULT_CLIP_DURATION_SECONDS,
  clipSource: 'desktop',
  clipsFolderId: null,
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
  lastRunVersion: null
}

/** One search hit from the MyInstants sound store. */
export interface StoreSearchResult {
  /** relative "/media/sounds/....mp3" path on myinstants.com - stable and unique per sound,
   *  used both to fetch it and as its list key (MyInstants exposes no numeric id in search HTML). */
  mp3Path: string
  title: string
}

export interface ImportedSoundFile {
  filePath: string
  name: string
  ext: string
}

export interface SetKeybindResult {
  sounds: Sound[]
  error?: string
}
