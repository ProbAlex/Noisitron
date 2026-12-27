import { useEffect, useState, type ReactNode } from 'react'
import {
  Check,
  Copy,
  Disc,
  FolderOpen,
  HardDrive,
  Headphones,
  Info,
  Mic,
  Monitor,
  Moon,
  Palette,
  Power,
  RefreshCw,
  Sliders,
  Sun,
  Terminal
} from 'lucide-react'
import {
  CLIP_DURATION_OPTIONS,
  type ClipAudioSource,
  type NoiseSuppressionMode,
  type PadSizePreference,
  type ThemePreference
} from '@shared/types'
import { useSoundboardStore, type SettingsSection } from '../store/soundboard'
import { VolumeSlider } from './VolumeSlider'
import { KeybindRecorder } from './KeybindRecorder'
import { ToggleSwitch } from './ToggleSwitch'
import { COLOR_PALETTES } from '../data/themes'

const SECTIONS: { id: SettingsSection; label: string; hint: string; icon: typeof Mic }[] = [
  { id: 'audio', label: 'Audio & Mic', hint: 'Devices & noise removal', icon: Mic },
  { id: 'clip', label: 'Instant Clip', hint: 'Clip what just happened', icon: Disc },
  { id: 'playback', label: 'Playback & Controls', hint: 'Overlap, stop keybind', icon: Sliders },
  { id: 'appearance', label: 'Appearance', hint: 'Theme & pad size', icon: Palette },
  { id: 'library', label: 'Library & Stream Deck', hint: 'Files & CLI triggers', icon: HardDrive },
  { id: 'general', label: 'General & App', hint: 'Tray, startup & version', icon: Info }
]

function SettingsCard({
  title,
  description,
  action,
  children
}: {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-ink-primary">{title}</h2>
          {description && (
            <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{description}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function CopyableCommand({ label, command }: { label: string; command: string | null }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-ink-secondary">{label}</span>
      <div className="flex items-center gap-2 rounded-xl border border-line bg-surface-well px-3 py-2">
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-ink-primary">
          {command ?? 'Resolving…'}
        </code>
        <button
          type="button"
          disabled={!command}
          onClick={() => {
            if (!command) return
            void window.api.app.copyToClipboard(command)
            setCopied(true)
            setTimeout(() => setCopied(false), 1300)
          }}
          className="pressable inline-flex shrink-0 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:border-line-strong hover:text-ink-primary disabled:opacity-40"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-live" strokeWidth={2} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" strokeWidth={1.75} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export function SettingsView() {
  const settingsSection = useSoundboardStore((s) => s.settingsSection)
  const openSettings = useSoundboardStore((s) => s.openSettings)
  const appVersion = useSoundboardStore((s) => s.appVersion)

  const sourceDevices = useSoundboardStore((s) => s.sourceDevices)
  const sinkDevices = useSoundboardStore((s) => s.sinkDevices)
  const micSourceName = useSoundboardStore((s) => s.micSourceName)
  const headphoneSinkName = useSoundboardStore((s) => s.headphoneSinkName)
  const setMicSourceName = useSoundboardStore((s) => s.setMicSourceName)
  const noiseSuppression = useSoundboardStore((s) => s.noiseSuppression)
  const setNoiseSuppression = useSoundboardStore((s) => s.setNoiseSuppression)
  const noiseSuppressionStrength = useSoundboardStore((s) => s.noiseSuppressionStrength)
  const setNoiseSuppressionStrength = useSoundboardStore((s) => s.setNoiseSuppressionStrength)
  const setHeadphoneSinkName = useSoundboardStore((s) => s.setHeadphoneSinkName)
  const micStatus = useSoundboardStore((s) => s.micStatus)
  const setMicInputVolumePercent = useSoundboardStore((s) => s.setMicInputVolumePercent)
  const refreshDevices = useSoundboardStore((s) => s.refreshDevices)
  const reconnectVirtualMic = useSoundboardStore((s) => s.reconnectVirtualMic)

  const sounds = useSoundboardStore((s) => s.sounds)
  const folders = useSoundboardStore((s) => s.folders)
  const globalShortcutsSupported = useSoundboardStore((s) => s.globalShortcutsSupported)

  const clipKeybind = useSoundboardStore((s) => s.clipKeybind)
  const clipEnabled = useSoundboardStore((s) => s.clipEnabled)
  const clipDurationSeconds = useSoundboardStore((s) => s.clipDurationSeconds)
  const clipSource = useSoundboardStore((s) => s.clipSource)
  const clipStatus = useSoundboardStore((s) => s.clipStatus)
  const clipNotifyWhenHidden = useSoundboardStore((s) => s.clipNotifyWhenHidden)
  const setClipKeybind = useSoundboardStore((s) => s.setClipKeybind)
  const setClipEnabled = useSoundboardStore((s) => s.setClipEnabled)
  const setClipDuration = useSoundboardStore((s) => s.setClipDuration)
  const setClipSource = useSoundboardStore((s) => s.setClipSource)
  const saveClipNow = useSoundboardStore((s) => s.saveClipNow)

  const overlapPlayback = useSoundboardStore((s) => s.overlapPlayback)
  const stopAllKeybind = useSoundboardStore((s) => s.stopAllKeybind)
  const setStopAllKeybind = useSoundboardStore((s) => s.setStopAllKeybind)
  const defaultSoundVolume = useSoundboardStore((s) => s.defaultSoundVolume)
  const confirmDelete = useSoundboardStore((s) => s.confirmDelete)
  const closeToTray = useSoundboardStore((s) => s.closeToTray)
  const startMinimized = useSoundboardStore((s) => s.startMinimized)
  const theme = useSoundboardStore((s) => s.theme)
  const colorPalette = useSoundboardStore((s) => s.colorPalette)
  const padSize = useSoundboardStore((s) => s.padSize)
  const showKeybindBadges = useSoundboardStore((s) => s.showKeybindBadges)
  const updatePreferences = useSoundboardStore((s) => s.updatePreferences)

  const [micVolume, setMicVolume] = useState(micStatus?.micLoopbackVolumePercent ?? 100)
  const [refreshing, setRefreshing] = useState(false)
  const [savingClip, setSavingClip] = useState(false)
  const [execPath, setExecPath] = useState<string | null>(null)
  const [copiedDiscord, setCopiedDiscord] = useState(false)

  useEffect(() => {
    if (micStatus) setMicVolume(micStatus.micLoopbackVolumePercent)
  }, [micStatus?.micLoopbackVolumePercent])

  useEffect(() => {
    void window.api.app.getExecPath().then(setExecPath)
  }, [])

  const defaultMicDescription =
    sourceDevices.find((d) => d.name === micStatus?.defaultSourceName)?.description ?? null
  const exampleSoundName = sounds[0]?.name ?? 'Airhorn'
  const approxBufferMb = (
    (clipDurationSeconds * 192000 * (clipSource === 'both' ? 2 : 1)) /
    (1024 * 1024)
  ).toFixed(1)

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      {/* Left Settings Category Menu */}
      <nav
        aria-label="Settings categories"
        className="flex w-56 shrink-0 flex-col gap-1 overflow-y-auto border-r border-line-subtle bg-canvas px-3 py-5"
      >
        <div className="mb-2 px-2.5">
          <h1 className="text-base font-semibold tracking-tight text-ink-primary">Settings</h1>
        </div>

        {SECTIONS.map((sec) => {
          const Icon = sec.icon
          const active = settingsSection === sec.id
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => openSettings(sec.id)}
              className={`pressable flex items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors ${
                active
                  ? 'bg-surface text-ink-primary ring-1 ring-line'
                  : 'text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
              }`}
            >
              <Icon
                className={`mt-0.5 h-4 w-4 shrink-0 ${active ? 'text-accent' : 'text-ink-muted'}`}
                strokeWidth={1.75}
              />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium leading-tight">{sec.label}</div>
                <div className="mt-0.5 truncate text-[11px] text-ink-muted">{sec.hint}</div>
              </div>
            </button>
          )
        })}
      </nav>

      {/* Right Settings Content Pane */}
      <div className="flex-1 overflow-y-auto px-7 py-6">
        <div className="mx-auto flex max-w-2xl flex-col gap-5 pb-8">
          {/* ================= AUDIO & MIC ================= */}
          {settingsSection === 'audio' && (
            <>
              <SettingsCard
                title="Virtual Microphone"
                description="Noisitron mixes your voice and sound clips into one virtual mic for Discord."
                action={
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        setRefreshing(true)
                        await refreshDevices()
                        setRefreshing(false)
                      }}
                      disabled={refreshing}
                      className="pressable inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface-well px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-line-strong hover:text-ink-primary disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                        strokeWidth={1.75}
                      />
                      <span>Refresh</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void reconnectVirtualMic()}
                      className="pressable rounded-xl border border-line bg-surface-well px-3 py-1.5 text-xs font-medium text-ink-primary hover:border-accent hover:text-accent"
                    >
                      Reconnect
                    </button>
                  </div>
                }
              >
                <div
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                    micStatus?.active
                      ? 'border-live/30 bg-live-soft text-ink-primary'
                      : 'border-danger/30 bg-danger-soft text-danger'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${micStatus?.active ? 'bg-live' : 'bg-danger'}`}
                    />
                    <span className="font-medium">
                      {micStatus?.active ? 'Active and ready for Discord' : 'Virtual mic offline'}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-ink-secondary">
                    Noisitron_Virtual_Mic
                  </span>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-ink-secondary">Your Microphone</span>
                  <select
                    value={micSourceName ?? ''}
                    onChange={(e) => void setMicSourceName(e.target.value || null)}
                    className="rounded-xl border border-line bg-surface-well px-3 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
                  >
                    <option value="">
                      {defaultMicDescription
                        ? `System default (${defaultMicDescription})`
                        : 'System default'}
                    </option>
                    {sourceDevices.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.description}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex flex-col gap-1.5">
                  <VolumeSlider
                    label="Mic Input Level"
                    value={micVolume}
                    min={0}
                    max={150}
                    step={1}
                    unit="percent"
                    onChange={(v) => {
                      setMicVolume(v)
                      void setMicInputVolumePercent(v)
                    }}
                  />
                  <span className="text-xs text-ink-muted">
                    Adjusts your own voice level before it is sent to Discord.
                  </span>
                </div>
              </SettingsCard>

              <SettingsCard
                title="Noise Suppression"
                description="Clean up keyboard clicks and fan hum completely on your device — nothing is uploaded."
              >
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        id: 'none',
                        title: 'Off',
                        desc: 'Raw mic audio, zero processing.'
                      },
                      {
                        id: 'local-light',
                        title: 'Natural',
                        desc: 'Keeps soft speech natural with light cleanup.'
                      },
                      {
                        id: 'local',
                        title: 'Strong',
                        desc: 'Maximum background noise removal.'
                      }
                    ] as { id: NoiseSuppressionMode; title: string; desc: string }[]
                  ).map((opt) => {
                    const selected = noiseSuppression === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => void setNoiseSuppression(opt.id)}
                        className={`pressable flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                          selected
                            ? 'border-accent bg-accent-soft'
                            : 'border-line bg-surface-well hover:border-line-strong'
                        }`}
                      >
                        <span className="text-sm font-semibold text-ink-primary">{opt.title}</span>
                        <span className="mt-1 text-[11px] leading-snug text-ink-muted">
                          {opt.desc}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {noiseSuppression !== 'none' && (
                  <div className="flex flex-col gap-1.5 pt-1">
                    <VolumeSlider
                      label="Suppression Strength"
                      value={noiseSuppressionStrength}
                      min={0}
                      max={100}
                      step={1}
                      unit="percent"
                      onChange={setNoiseSuppressionStrength}
                    />
                    <span className="text-xs text-ink-muted">
                      Lower mixes more of your natural voice back in; higher removes more noise.
                    </span>
                  </div>
                )}

                {micStatus?.noiseSuppressionError && (
                  <p className="rounded-xl border border-warn/30 bg-warn-soft px-3 py-2 text-xs text-warn">
                    {micStatus.noiseSuppressionError}
                  </p>
                )}
              </SettingsCard>

              <SettingsCard
                title="Headphones & Discord"
                description="Choose where you hear soundboard playback, and point Discord at Noisitron."
              >
                <label className="flex flex-col gap-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                    <Headphones className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
                    <span>Headphone / Monitor Output</span>
                  </span>
                  <select
                    value={headphoneSinkName ?? ''}
                    onChange={(e) => void setHeadphoneSinkName(e.target.value || null)}
                    className="rounded-xl border border-line bg-surface-well px-3 py-2.5 text-sm text-ink-primary outline-none focus:border-accent"
                  >
                    <option value="">System default</option>
                    {sinkDevices.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.description}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="rounded-xl border border-line bg-surface-well p-3.5">
                  <div className="text-xs font-semibold text-ink-primary">
                    Connect to Discord in 10 seconds
                  </div>
                  <ol className="mt-1.5 list-inside list-decimal space-y-1 text-xs text-ink-secondary">
                    <li>Open Discord Settings → Voice &amp; Video.</li>
                    <li>Set Input Device to the virtual mic below.</li>
                    <li>Click any pad in Noisitron — Discord hears your mic and sounds mixed together.</li>
                  </ol>
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2">
                    <code className="min-w-0 flex-1 truncate font-mono text-xs text-ink-primary">
                      Monitor of Noisitron_Virtual_Mic
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        void window.api.app.copyToClipboard('Monitor of Noisitron_Virtual_Mic')
                        setCopiedDiscord(true)
                        setTimeout(() => setCopiedDiscord(false), 1400)
                      }}
                      className="pressable inline-flex items-center gap-1 rounded-md border border-line bg-surface-well px-2 py-1 text-[11px] font-medium text-ink-secondary hover:text-ink-primary"
                    >
                      {copiedDiscord ? (
                        <>
                          <Check className="h-3 w-3 text-live" strokeWidth={2} />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" strokeWidth={1.75} />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </SettingsCard>
            </>
          )}

          {/* ================= INSTANT CLIP ================= */}
          {settingsSection === 'clip' && (
            <>
              <SettingsCard
                title="Instant Audio Clip"
                description="Keep a short rolling audio buffer in memory so one keybind saves what just happened straight into your Clips folder."
                action={
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                      clipStatus?.active
                        ? 'border-live/30 bg-live-soft text-live'
                        : 'border-line bg-surface-well text-ink-muted'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        clipStatus?.active ? 'bg-live' : 'bg-ink-muted'
                      }`}
                    />
                    {clipStatus?.active ? `Buffering ${clipDurationSeconds}s` : 'Off'}
                  </span>
                }
              >
                <ToggleSwitch
                  checked={clipEnabled}
                  onChange={(v) => void setClipEnabled(v)}
                  label="Keep audio buffer active"
                  description="Turns on automatically when you assign a clip keybind."
                />

                <div className="flex flex-col gap-2 border-t border-line-subtle pt-4">
                  <span className="text-xs font-medium text-ink-secondary">Clip Keybind</span>
                  <KeybindRecorder
                    value={clipKeybind}
                    onSet={setClipKeybind}
                    supported={globalShortcutsSupported}
                    placeholder="Click to set clip shortcut (e.g. Ctrl + Shift + F9)"
                  />
                </div>

                {clipStatus?.error && (
                  <p className="rounded-xl border border-warn/30 bg-warn-soft px-3 py-2 text-xs text-warn">
                    {clipStatus.error}
                  </p>
                )}

                <div className="flex items-center justify-between gap-3 border-t border-line-subtle pt-4">
                  <span className="text-xs text-ink-muted">
                    Saved clips appear in your <strong className="text-ink-primary">Clips</strong>{' '}
                    folder as lossless .wav files ready to trim.
                  </span>
                  <button
                    type="button"
                    disabled={!clipStatus?.active || savingClip}
                    onClick={async () => {
                      setSavingClip(true)
                      try {
                        await saveClipNow()
                      } finally {
                        setSavingClip(false)
                      }
                    }}
                    className="pressable inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent-fill px-3.5 py-2 text-xs font-medium text-accent-ink hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Disc className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>{savingClip ? 'Saving…' : 'Save Clip Now'}</span>
                  </button>
                </div>
              </SettingsCard>

              <SettingsCard
                title="Recording Options"
                description="Pick how far back to clip and which audio gets captured."
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-secondary">Clip Length</span>
                    <span className="font-mono text-[11px] text-ink-muted">
                      ~{approxBufferMb} MB RAM
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {CLIP_DURATION_OPTIONS.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => void setClipDuration(sec)}
                        className={`pressable rounded-xl border py-2 font-mono text-xs font-medium transition-colors ${
                          clipDurationSeconds === sec
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-line bg-surface-well text-ink-secondary hover:border-line-strong hover:text-ink-primary'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <span className="text-xs font-medium text-ink-secondary">What to Record</span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        {
                          id: 'desktop',
                          title: 'What I Hear',
                          desc: 'Friends in Discord, games & desktop audio.'
                        },
                        {
                          id: 'both',
                          title: 'Desktop + Mic',
                          desc: 'Friends and your own voice mixed together.'
                        },
                        {
                          id: 'mic',
                          title: 'My Mic Only',
                          desc: 'Only your microphone input.'
                        }
                      ] as { id: ClipAudioSource; title: string; desc: string }[]
                    ).map((opt) => {
                      const selected = clipSource === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => void setClipSource(opt.id)}
                          className={`pressable flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                            selected
                              ? 'border-accent bg-accent-soft'
                              : 'border-line bg-surface-well hover:border-line-strong'
                          }`}
                        >
                          <span className="text-xs font-semibold text-ink-primary">{opt.title}</span>
                          <span className="mt-1 text-[11px] leading-snug text-ink-muted">
                            {opt.desc}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="border-t border-line-subtle pt-4">
                  <ToggleSwitch
                    checked={clipNotifyWhenHidden}
                    onChange={(v) => void updatePreferences({ clipNotifyWhenHidden: v })}
                    label="Show desktop notification when minimized"
                    description="Confirms your clip saved while you're in a game or Discord."
                  />
                </div>
              </SettingsCard>
            </>
          )}

          {/* ================= PLAYBACK & CONTROLS ================= */}
          {settingsSection === 'playback' && (
            <>
              <SettingsCard
                title="Sound Playback"
                description="Control how sounds behave when you trigger them."
              >
                <ToggleSwitch
                  checked={overlapPlayback}
                  onChange={(v) => void updatePreferences({ overlapPlayback: v })}
                  label="Allow overlapping sounds"
                  description="When off, playing a new sound automatically stops anything already playing."
                />

                <div className="border-t border-line-subtle pt-4">
                  <VolumeSlider
                    label="Default volume for newly added sounds"
                    value={defaultSoundVolume}
                    onChange={(v) => void updatePreferences({ defaultSoundVolume: v })}
                  />
                  <p className="mt-1.5 text-xs text-ink-muted">
                    Applies to new imports, Store downloads, and saved clips. Existing sounds keep
                    their individual levels.
                  </p>
                </div>

                <div className="border-t border-line-subtle pt-4">
                  <ToggleSwitch
                    checked={confirmDelete}
                    onChange={(v) => void updatePreferences({ confirmDelete: v })}
                    label="Confirm before deleting a sound"
                    description="Requires a second click before permanently removing a sound from your library."
                  />
                </div>
              </SettingsCard>

              <SettingsCard
                title="Stop All Shortcut"
                description="Instantly silence every playing sound with a global panic keybind."
              >
                <KeybindRecorder
                  value={stopAllKeybind}
                  onSet={setStopAllKeybind}
                  supported={globalShortcutsSupported}
                  placeholder="Click to set Stop All shortcut"
                />
              </SettingsCard>
            </>
          )}

          {/* ================= APPEARANCE ================= */}
          {settingsSection === 'appearance' && (
            <>
              <SettingsCard
                title="Color Theme"
                description="Choose your studio palette. You can also switch palettes anytime from the sidebar."
              >
                <div className="grid grid-cols-3 gap-2.5">
                  {COLOR_PALETTES.map((p) => {
                    const selected = colorPalette === p.id
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => void updatePreferences({ colorPalette: p.id })}
                        className={`pressable flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          selected
                            ? 'border-accent bg-accent-soft text-ink-primary'
                            : 'border-line bg-surface-well text-ink-secondary hover:border-line-strong hover:text-ink-primary'
                        }`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-full ring-1 ring-black/20"
                          style={{ backgroundColor: p.swatch }}
                          aria-hidden
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-ink-primary">
                            {p.name}
                          </div>
                          <div className="truncate text-[10px] text-ink-muted">{p.hint}</div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </SettingsCard>

              <SettingsCard
                title="Mode"
                description="Pick dark mode for dimly lit rooms, light mode for daytime, or follow your OS."
              >
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'dark', label: 'Dark', icon: Moon },
                      { id: 'light', label: 'Light', icon: Sun },
                      { id: 'system', label: 'System', icon: Monitor }
                    ] as { id: ThemePreference; label: string; icon: typeof Moon }[]
                  ).map((opt) => {
                    const Icon = opt.icon
                    const selected = theme === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => void updatePreferences({ theme: opt.id })}
                        className={`pressable flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left transition-colors ${
                          selected
                            ? 'border-accent bg-accent-soft text-ink-primary'
                            : 'border-line bg-surface-well text-ink-secondary hover:border-line-strong hover:text-ink-primary'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 ${selected ? 'text-accent' : 'text-ink-muted'}`}
                          strokeWidth={1.75}
                        />
                        <span className="text-sm font-medium">{opt.label}</span>
                      </button>
                    )
                  })}
                </div>
              </SettingsCard>

              <SettingsCard
                title="Soundboard Layout"
                description="Tune pad density and what shows on each pad."
              >
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-ink-secondary">Pad Size</span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'compact', label: 'Compact', desc: 'More pads on screen' },
                        { id: 'comfortable', label: 'Comfortable', desc: 'Balanced default' },
                        { id: 'large', label: 'Large', desc: 'Big easy targets' }
                      ] as { id: PadSizePreference; label: string; desc: string }[]
                    ).map((opt) => {
                      const selected = padSize === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => void updatePreferences({ padSize: opt.id })}
                          className={`pressable flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                            selected
                              ? 'border-accent bg-accent-soft'
                              : 'border-line bg-surface-well hover:border-line-strong'
                          }`}
                        >
                          <span className="text-sm font-medium text-ink-primary">{opt.label}</span>
                          <span className="mt-0.5 text-[11px] text-ink-muted">{opt.desc}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="border-t border-line-subtle pt-4">
                  <ToggleSwitch
                    checked={showKeybindBadges}
                    onChange={(v) => void updatePreferences({ showKeybindBadges: v })}
                    label="Show keybind badges on pads"
                    description="Displays assigned global shortcuts in the corner of each sound pad."
                  />
                </div>
              </SettingsCard>
            </>
          )}

          {/* ================= LIBRARY & INTEGRATIONS ================= */}
          {settingsSection === 'library' && (
            <>
              <SettingsCard
                title="Local Library Files"
                description="All imported audio, custom icons, and saved clips stay locally on your computer."
              >
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-line bg-surface-well px-3.5 py-2.5">
                    <div className="font-mono text-lg font-semibold tabular-nums text-ink-primary">
                      {sounds.length}
                    </div>
                    <div className="text-[11px] text-ink-muted">Total sounds</div>
                  </div>
                  <div className="rounded-xl border border-line bg-surface-well px-3.5 py-2.5">
                    <div className="font-mono text-lg font-semibold tabular-nums text-ink-primary">
                      {folders.length}
                    </div>
                    <div className="text-[11px] text-ink-muted">Folders</div>
                  </div>
                  <div className="rounded-xl border border-line bg-surface-well px-3.5 py-2.5">
                    <div className="font-mono text-lg font-semibold tabular-nums text-ink-primary">
                      {sounds.filter((s) => s.keybind).length}
                    </div>
                    <div className="text-[11px] text-ink-muted">Bound shortcuts</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void window.api.app.openSoundsFolder()}
                    className="pressable inline-flex items-center gap-2 rounded-xl border border-line bg-surface-well px-3.5 py-2 text-xs font-medium text-ink-primary hover:border-line-strong"
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                    <span>Open Sounds Folder</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void window.api.app.openConfigFolder()}
                    className="pressable inline-flex items-center gap-2 rounded-xl border border-line bg-surface-well px-3.5 py-2 text-xs font-medium text-ink-secondary hover:border-line-strong hover:text-ink-primary"
                  >
                    <Terminal className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Open Config Folder</span>
                  </button>
                </div>
              </SettingsCard>

              <SettingsCard
                title="Stream Deck & Command Line"
                description="Trigger sounds, save clips, or stop playback from a Stream Deck or desktop shortcut (great on Wayland too)."
              >
                <CopyableCommand
                  label="Play a specific sound"
                  command={execPath ? `${execPath} --play="${exampleSoundName}"` : null}
                />
                <CopyableCommand
                  label="Save an instant audio clip"
                  command={execPath ? `${execPath} --clip` : null}
                />
                <CopyableCommand
                  label="Stop all playing sounds"
                  command={execPath ? `${execPath} --stop` : null}
                />
                <CopyableCommand
                  label="List all sound names & IDs"
                  command={execPath ? `${execPath} --list-sounds` : null}
                />

                {!globalShortcutsSupported && (
                  <p className="rounded-xl border border-warn/30 bg-warn-soft px-3 py-2.5 text-xs leading-relaxed text-warn">
                    Global keybinds aren't exposed by this desktop session (common on Wayland).
                    Bind the commands above in your desktop environment's keyboard shortcuts or
                    Stream Deck instead — they run silently in the background.
                  </p>
                )}
              </SettingsCard>
            </>
          )}

          {/* ================= GENERAL & APP ================= */}
          {settingsSection === 'general' && (
            <>
              <SettingsCard
                title="Window & System Tray"
                description="Decide how Noisitron runs in the background while you're in calls."
              >
                <ToggleSwitch
                  checked={closeToTray}
                  onChange={(v) => void updatePreferences({ closeToTray: v })}
                  label="Minimize to system tray when closing window"
                  description="Keeps your virtual mic, keybinds, and instant clip buffer active when you click X."
                />

                <div className="border-t border-line-subtle pt-4">
                  <ToggleSwitch
                    checked={startMinimized}
                    onChange={(v) => void updatePreferences({ startMinimized: v })}
                    label="Start minimized to tray"
                    description="Launches quietly in the background without popping the window open."
                  />
                </div>
              </SettingsCard>

              <SettingsCard
                title="About Noisitron"
                description="Open-source Linux soundboard for PulseAudio and PipeWire."
              >
                <div className="flex items-center justify-between rounded-xl border border-line bg-surface-well px-4 py-3">
                  <div>
                    <div className="text-sm font-semibold text-ink-primary">Noisitron</div>
                    <div className="mt-0.5 font-mono text-xs text-ink-muted">
                      Version {appVersion}
                    </div>
                  </div>
                  <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-secondary">
                    GPL-3.0
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-line-subtle pt-4">
                  <span className="text-xs text-ink-muted">
                    Quitting tears down the virtual mic and stops background shortcuts.
                  </span>
                  <button
                    type="button"
                    onClick={() => void window.api.app.quit()}
                    className="pressable inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-danger/40 bg-danger-soft px-3.5 py-2 text-xs font-semibold text-danger hover:border-danger"
                  >
                    <Power className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Quit Noisitron</span>
                  </button>
                </div>
              </SettingsCard>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
