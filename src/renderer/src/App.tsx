import { useEffect, useState } from 'react'
import { useSoundboardStore } from './store/soundboard'
import { SoundGrid } from './components/SoundGrid'
import { Sidebar } from './components/Sidebar'
import { GlobalVolumeBar } from './components/GlobalVolumeBar'
import { StatusBadge } from './components/StatusBadge'
import { SettingsModal } from './components/SettingsModal'
import { SoundEditMenu } from './components/SoundEditMenu'
import { TrimEditor } from './components/TrimEditor'
import { Breadcrumb } from './components/Breadcrumb'
import { StoreModal } from './components/StoreModal'
import { formatAccelerator } from './utils/accelerator'

function App() {
  const ready = useSoundboardStore((s) => s.ready)
  const errorMessage = useSoundboardStore((s) => s.errorMessage)
  const init = useSoundboardStore((s) => s.init)
  const importSounds = useSoundboardStore((s) => s.importSounds)
  const importFolder = useSoundboardStore((s) => s.importFolder)
  const clipEnabled = useSoundboardStore((s) => s.clipEnabled)
  const clipKeybind = useSoundboardStore((s) => s.clipKeybind)
  const clipStatus = useSoundboardStore((s) => s.clipStatus)
  const clipToast = useSoundboardStore((s) => s.clipToast)
  const saveClipNow = useSoundboardStore((s) => s.saveClipNow)
  const dismissClipToast = useSoundboardStore((s) => s.dismissClipToast)
  const openTrimEditor = useSoundboardStore((s) => s.openTrimEditor)
  const selectFolder = useSoundboardStore((s) => s.selectFolder)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [storeOpen, setStoreOpen] = useState(false)

  useEffect(() => {
    void init()
  }, [init])

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center text-slate-500">
        Starting up…
      </div>
    )
  }

  return (
    <div className="flex h-screen">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-base-700 bg-base-850/80 px-6 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <h1 className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-lg font-bold tracking-tight text-transparent">
              noisitron
            </h1>
            <StatusBadge />
          </div>
          <div className="flex items-center gap-2">
            {clipEnabled && (
              <button
                onClick={() => void saveClipNow()}
                disabled={!clipStatus?.active}
                title={
                  clipKeybind
                    ? `Save audio clip (${formatAccelerator(clipKeybind)})`
                    : 'Save audio clip'
                }
                className="flex items-center gap-1.5 rounded-lg border border-base-600 px-3 py-1.5 text-sm font-medium text-slate-200 transition-colors hover:border-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="h-2 w-2 rounded-full bg-rose-500" aria-hidden />
                Clip
              </button>
            )}
            <button
              onClick={() => void importSounds()}
              className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
            >
              ＋ Files
            </button>
            <button
              onClick={() => void importFolder()}
              className="rounded-lg border border-base-600 px-3 py-1.5 text-sm font-medium text-slate-300 transition-colors hover:border-base-500 hover:text-slate-100"
            >
              ＋ Folder
            </button>
            <button
              onClick={() => setStoreOpen(true)}
              title="Sound Store"
              className="rounded-lg border border-base-600 px-3 py-1.5 text-sm text-slate-300 transition-colors hover:border-base-500 hover:text-slate-100"
            >
              🛒 Store
            </button>
            <button
              onClick={() => setSettingsOpen(true)}
              title="Settings"
              className="rounded-lg border border-base-600 px-3 py-1.5 text-sm text-slate-300 transition-colors hover:border-base-500 hover:text-slate-100"
            >
              ⚙ Settings
            </button>
          </div>
        </header>

        {errorMessage && (
          <div className="border-b border-red-900/50 bg-red-950/40 px-6 py-2 text-xs text-red-300">
            {errorMessage}
          </div>
        )}

        <Breadcrumb />

        <main className="flex-1 overflow-y-auto px-6 pb-5 pt-3">
          <SoundGrid />
        </main>

        <GlobalVolumeBar />
      </div>

      <SoundEditMenu />
      <TrimEditor />
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      {storeOpen && <StoreModal onClose={() => setStoreOpen(false)} />}

      {clipToast && (
        <div
          className={`fixed bottom-20 right-6 z-40 flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm shadow-2xl shadow-black/50 animate-pop-in ${
            clipToast.isError
              ? 'border-red-800/70 bg-red-950/95 text-red-200'
              : 'border-base-600 bg-base-850/95 text-slate-100'
          }`}
        >
          <span>{clipToast.message}</span>
          {clipToast.soundId && (
            <>
              <button
                onClick={() => {
                  const id = clipToast.soundId!
                  dismissClipToast()
                  openTrimEditor(id)
                }}
                className="rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-white hover:bg-accent-hover"
              >
                Trim
              </button>
              {clipToast.folderId && (
                <button
                  onClick={() => {
                    const folderId = clipToast.folderId ?? null
                    dismissClipToast()
                    selectFolder(folderId)
                  }}
                  className="rounded-md border border-base-600 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-base-500 hover:text-white"
                >
                  Open Clips
                </button>
              )}
            </>
          )}
          <button
            onClick={dismissClipToast}
            className="text-xs text-slate-400 hover:text-slate-200"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  )
}

export default App
