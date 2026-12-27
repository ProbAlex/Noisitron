import { useEffect } from 'react'
import { AlertCircle, Scissors, X } from 'lucide-react'
import { useSoundboardStore } from './store/soundboard'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { SoundGrid } from './components/SoundGrid'
import { SoundInspector } from './components/SoundInspector'
import { GlobalVolumeBar } from './components/GlobalVolumeBar'
import { StoreView } from './components/StoreView'
import { SettingsView } from './components/SettingsView'
import { TrimEditor } from './components/TrimEditor'
import { BrandMark } from './components/BrandMark'

function App() {
  const ready = useSoundboardStore((s) => s.ready)
  const activeView = useSoundboardStore((s) => s.activeView)
  const errorMessage = useSoundboardStore((s) => s.errorMessage)
  const reconnectVirtualMic = useSoundboardStore((s) => s.reconnectVirtualMic)
  const toast = useSoundboardStore((s) => s.toast)
  const dismissToast = useSoundboardStore((s) => s.dismissToast)
  const openTrimEditor = useSoundboardStore((s) => s.openTrimEditor)
  const selectFolder = useSoundboardStore((s) => s.selectFolder)
  const init = useSoundboardStore((s) => s.init)

  useEffect(() => {
    void init()
  }, [init])

  if (!ready) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-canvas text-ink-muted">
        <BrandMark className="h-9 w-9" />
        <span className="text-sm font-medium text-ink-secondary">Starting Noisitron…</span>
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-canvas text-ink-primary">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        {errorMessage && (
          <div className="flex items-center justify-between gap-3 border-b border-danger/30 bg-danger-soft px-5 py-2 text-xs text-danger">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => void reconnectVirtualMic()}
              className="pressable shrink-0 rounded-lg border border-danger/40 bg-surface px-2.5 py-1 text-[11px] font-medium text-danger hover:border-danger"
            >
              Reconnect
            </button>
          </div>
        )}

        {(activeView === 'board' || activeView === 'favorites') && (
          <>
            <TopBar />
            <div className="flex min-h-0 flex-1 overflow-hidden">
              <main className="flex-1 overflow-y-auto px-5 py-4">
                <SoundGrid />
              </main>
              <SoundInspector />
            </div>
          </>
        )}

        {activeView === 'store' && <StoreView />}
        {activeView === 'settings' && <SettingsView />}

        <GlobalVolumeBar />
      </div>

      <TrimEditor />

      {/* Non-intrusive Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 right-5 z-40 flex items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-sm shadow-xl shadow-black/35 animate-pop-in ${
            toast.tone === 'error'
              ? 'border-danger/45 bg-surface-elevated text-danger'
              : 'border-line-strong bg-surface-elevated text-ink-primary'
          }`}
        >
          <span className="text-[13px] font-medium">{toast.message}</span>
          {toast.soundId && (
            <button
              type="button"
              onClick={() => {
                const id = toast.soundId!
                dismissToast()
                openTrimEditor(id)
              }}
              className="pressable inline-flex items-center gap-1 rounded-lg bg-accent-fill px-2.5 py-1 text-xs font-medium text-accent-ink hover:bg-accent-hover"
            >
              <Scissors className="h-3 w-3" strokeWidth={1.75} />
              <span>Trim</span>
            </button>
          )}
          {toast.folderId && (
            <button
              type="button"
              onClick={() => {
                const folderId = toast.folderId ?? null
                dismissToast()
                selectFolder(folderId)
              }}
              className="pressable rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-line-strong hover:text-ink-primary"
            >
              Open Clips
            </button>
          )}
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:text-ink-primary"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      )}
    </div>
  )
}

export default App
