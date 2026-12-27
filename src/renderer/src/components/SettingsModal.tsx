import { useEffect, useState } from 'react'
import { CLIP_DURATION_OPTIONS, type ClipAudioSource } from '@shared/types'
import { useSoundboardStore } from '../store/soundboard'
import { VolumeSlider } from './VolumeSlider'
import { KeybindRecorder } from './KeybindRecorder'

interface SettingsModalProps {
  onClose: () => void
}

function SectionHeading({ children }: { children: string }) {
  return <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{children}</h3>
}

function CopyableCommand({ command }: { command: string | null }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex items-center gap-2 rounded-lg border border-base-700 bg-base-950 px-3 py-2">
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap text-xs text-slate-300">
        {command ?? 'Resolving…'}
      </code>
      <button
        disabled={!command}
        onClick={() => {
          if (!command) return
          void window.api.app.copyToClipboard(command)
          setCopied(true)
          setTimeout(() => setCopied(false), 1200)
        }}
        className="shrink-0 rounded-md border border-base-600 px-2 py-1 text-[11px] font-medium text-slate-300 hover:border-base-500 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
}

export function SettingsModal({ onClose }: SettingsModalProps) {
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
  const globalShortcutsSupported = useSoundboardStore((s) => s.globalShortcutsSupported)
  const clipKeybind = useSoundboardStore((s) => s.clipKeybind)
  const clipEnabled = useSoundboardStore((s) => s.clipEnabled)
  const clipDurationSeconds = useSoundboardStore((s) => s.clipDurationSeconds)
  const clipSource = useSoundboardStore((s) => s.clipSource)
  const clipStatus = useSoundboardStore((s) => s.clipStatus)
  const setClipKeybind = useSoundboardStore((s) => s.setClipKeybind)
  const setClipEnabled = useSoundboardStore((s) => s.setClipEnabled)
  const setClipDuration = useSoundboardStore((s) => s.setClipDuration)
  const setClipSource = useSoundboardStore((s) => s.setClipSource)
  const saveClipNow = useSoundboardStore((s) => s.saveClipNow)

  const [micVolume, setMicVolume] = useState(micStatus?.micLoopbackVolumePercent ?? 100)
  const [refreshing, setRefreshing] = useState(false)
  const [savingClip, setSavingClip] = useState(false)
  const [execPath, setExecPath] = useState<string | null>(null)

  useEffect(() => {
    if (micStatus) setMicVolume(micStatus.micLoopbackVolumePercent)
  }, [micStatus?.micLoopbackVolumePercent])

  useEffect(() => {
    void window.api.app.getExecPath().then(setExecPath)
  }, [])

  const defaultMicDescription =
    sourceDevices.find((d) => d.name === micStatus?.defaultSourceName)?.description ?? null

  const exampleSoundName = sounds[0]?.name ?? 'Your Sound Name'

  return (
    <div
      className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-6 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-lg flex-col gap-6 overflow-y-auto rounded-2xl border border-base-700 bg-base-850 p-6 shadow-2xl shadow-black/50 animate-pop-in"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-100">Settings</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200">
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <SectionHeading>Audio routing</SectionHeading>
            <button
              onClick={async () => {
                setRefreshing(true)
                await refreshDevices()
                setRefreshing(false)
              }}
              className="text-[11px] font-medium text-accent hover:text-accent-hover disabled:opacity-50"
              disabled={refreshing}
            >
              {refreshing ? 'Refreshing…' : 'Refresh devices'}
            </button>
          </div>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-slate-300">Microphone (passed through to Discord)</span>
            <select
              value={micSourceName ?? ''}
              onChange={(e) => void setMicSourceName(e.target.value || null)}
              className="rounded-lg border border-base-600 bg-base-950 px-3 py-2 text-slate-200 outline-none focus:border-accent"
            >
              <option value="">
                {defaultMicDescription ? `System default (${defaultMicDescription})` : 'System default'}
              </option>
              {sourceDevices.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.description}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-slate-300">Noise suppression</span>
            <select
              value={noiseSuppression}
              onChange={(e) =>
                void setNoiseSuppression(
                  e.target.value === 'local' || e.target.value === 'local-light' ? e.target.value : 'none'
                )
              }
              className="rounded-lg border border-base-600 bg-base-950 px-3 py-2 text-slate-200 outline-none focus:border-accent"
            >
              <option value="none">None</option>
              <option value="local">Local (on this device)</option>
              <option value="local-light">Local light (more natural)</option>
            </select>
            <span className="text-xs text-slate-500">
              {noiseSuppression === 'local'
                ? 'Removes background noise from your mic using a model that runs entirely on this computer — nothing is uploaded.'
                : noiseSuppression === 'local-light'
                  ? 'Same on-device model, but keeps more of your natural voice while you talk, so it cuts off soft sounds and word endings less. Leaves a little more noise in.'
                  : 'Your mic is passed through exactly as it is.'}
            </span>
            {micStatus?.noiseSuppressionError && (
              <span className="text-xs text-amber-300">{micStatus.noiseSuppressionError}</span>
            )}
          </label>

          {noiseSuppression !== 'none' && (
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-300">Noise suppression strength</span>
              <VolumeSlider
                value={noiseSuppressionStrength}
                min={0}
                max={100}
                step={1}
                unit="percent"
                onChange={setNoiseSuppressionStrength}
              />
              <span className="text-xs text-slate-500">
                Lower it if your voice sounds robotic or choppy: some of your original mic is mixed back in. Higher removes
                more noise.
              </span>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-slate-300">Mic input level</span>
            <VolumeSlider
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
            <span className="text-xs text-slate-500">Raw gain on your voice before it reaches Discord.</span>
          </div>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-slate-300">Headphone / monitor output</span>
            <select
              value={headphoneSinkName ?? ''}
              onChange={(e) => void setHeadphoneSinkName(e.target.value || null)}
              className="rounded-lg border border-base-600 bg-base-950 px-3 py-2 text-slate-200 outline-none focus:border-accent"
            >
              <option value="">System default</option>
              {sinkDevices.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.description}
                </option>
              ))}
            </select>
          </label>

          <button
            onClick={() => void reconnectVirtualMic()}
            className="self-start text-[11px] font-medium text-accent hover:text-accent-hover"
          >
            Reconnect virtual microphone
          </button>

          <div className="rounded-lg border border-base-700 bg-base-900 p-3 text-xs leading-relaxed text-slate-400">
            In Discord, open <span className="text-slate-300">Settings → Voice &amp; Video</span> and set your
            Input Device to{' '}
            <span className="font-mono text-slate-200">Monitor of Noisitron_Virtual_Mic</span>. Discord will
            then hear your microphone and any sound you click here, mixed together.
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-base-700 pt-4">
          <div className="flex items-center justify-between">
            <SectionHeading>Instant clip</SectionHeading>
            <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span
                className={`h-2 w-2 rounded-full ${
                  clipStatus?.active
                    ? 'bg-emerald-400 shadow-[0_0_6px_theme(colors.emerald.400)]'
                    : 'bg-base-600'
                }`}
              />
              {clipStatus?.active ? `Buffering last ${clipDurationSeconds}s` : 'Off'}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-400">
            Continuously keeps the last few seconds of audio in memory so you can press a keybind
            to clip what just happened straight into your <span className="text-slate-300">Clips</span>{' '}
            folder — audio only, ready to trim and play.
          </p>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-base-700 bg-base-900 px-3 py-2.5">
            <div className="flex flex-col">
              <span className="text-sm font-medium text-slate-200">Keep audio buffer running</span>
              <span className="text-xs text-slate-500">
                Automatically turns on when you assign a keybind.
              </span>
            </div>
            <input
              type="checkbox"
              checked={clipEnabled}
              onChange={(e) => void setClipEnabled(e.target.checked)}
              className="h-4 w-4 accent-accent"
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-slate-300">Clip keybind</span>
            <KeybindRecorder
              value={clipKeybind}
              onSet={setClipKeybind}
              supported={globalShortcutsSupported}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-slate-300">Clip length</span>
            <div className="grid grid-cols-4 gap-2">
              {CLIP_DURATION_OPTIONS.map((sec) => (
                <button
                  key={sec}
                  onClick={() => void setClipDuration(sec)}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${
                    clipDurationSeconds === sec
                      ? 'border-accent bg-accent-soft text-slate-100'
                      : 'border-base-600 bg-base-950 text-slate-400 hover:border-base-500 hover:text-slate-200'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-slate-300">Audio to clip</span>
            <select
              value={clipSource}
              onChange={(e) => {
                const v = e.target.value
                const safe: ClipAudioSource = v === 'mic' || v === 'both' ? v : 'desktop'
                void setClipSource(safe)
              }}
              className="rounded-lg border border-base-600 bg-base-950 px-3 py-2 text-slate-200 outline-none focus:border-accent"
            >
              <option value="desktop">Desktop audio (what you hear)</option>
              <option value="both">Desktop audio + Microphone</option>
              <option value="mic">Microphone only</option>
            </select>
          </label>

          {clipStatus?.error && <span className="text-xs text-amber-300">{clipStatus.error}</span>}

          <div className="flex items-center gap-2">
            <button
              disabled={!clipStatus?.active || savingClip}
              onClick={async () => {
                setSavingClip(true)
                try {
                  await saveClipNow()
                } finally {
                  setSavingClip(false)
                }
              }}
              className="rounded-lg border border-base-600 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {savingClip ? 'Saving…' : 'Save clip now'}
            </button>
            <span className="text-xs text-slate-500">
              Saves as a .wav in Clips (right-click it to trim).
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-base-700 pt-4">
          <SectionHeading>Library</SectionHeading>
          <button
            onClick={() => void window.api.app.openSoundsFolder()}
            className="self-start rounded-lg border border-base-600 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-base-500 hover:text-slate-100"
          >
            Open sounds folder
          </button>
        </div>

        <div className="flex flex-col gap-3 border-t border-base-700 pt-4">
          <SectionHeading>Stream Deck / command line</SectionHeading>
          <p className="text-xs leading-relaxed text-slate-400">
            Point a Stream Deck "System: Open" action (or any launcher) at Noisitron with these flags. If
            Noisitron is already running, it plays instantly in the running app instead of opening a new window.
          </p>
          <CopyableCommand command={execPath ? `${execPath} --play="${exampleSoundName}"` : null} />
          <CopyableCommand command={execPath ? `${execPath} --clip` : null} />
          <CopyableCommand command={execPath ? `${execPath} --list-sounds` : null} />
          <p className="text-xs text-slate-500">
            <code className="text-slate-400">--clip</code> saves an instant audio clip (handy on
            Wayland or Stream Deck), and <code className="text-slate-400">--list-sounds</code> prints
            every sound's exact name and id. A global keybind for a sound is set from its right-click menu.
          </p>
          {!globalShortcutsSupported && (
            <p className="rounded-lg border border-amber-700/40 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-300">
              Global keybinds aren't available in this desktop session (common on Wayland) — right-click
              shortcuts won't register. The Stream Deck / CLI trigger above works regardless.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-base-700 pt-4">
          <SectionHeading>Application</SectionHeading>
          <p className="text-xs leading-relaxed text-slate-400">
            Closing this window (the X button, or a window manager close shortcut) minimizes
            Noisitron to the system tray instead of quitting — keybinds and the Stream Deck / CLI
            trigger keep working. Use the tray icon or the button below to fully quit.
          </p>
          <button
            onClick={() => void window.api.app.quit()}
            className="self-start rounded-lg border border-base-600 px-3 py-1.5 text-xs font-medium text-slate-400 hover:border-red-400 hover:text-red-400"
          >
            Quit Noisitron
          </button>
        </div>
      </div>
    </div>
  )
}
