import { useEffect, useRef, useState } from 'react'
import { Check, Download, Loader2, Play, Search, ShoppingBag, Square, X } from 'lucide-react'
import type { StoreSearchResult } from '@shared/types'
import { useSoundboardStore } from '../store/soundboard'

const DEBOUNCE_MS = 380
const QUICK_TAGS = ['vine boom', 'bruh', 'airhorn', 'applause', 'rimshot', 'sad trombone', 'alert']

export function StoreView() {
  const downloadStoreSound = useSoundboardStore((s) => s.downloadStoreSound)

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<StoreSearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [downloadedPaths, setDownloadedPaths] = useState<Set<string>>(new Set())
  const [downloadingPath, setDownloadingPath] = useState<string | null>(null)
  const [previewingPath, setPreviewingPath] = useState<string | null>(null)

  const requestIdRef = useRef(0)
  const previewAudioRef = useRef<HTMLAudioElement | null>(null)
  const previewUrlCacheRef = useRef<Map<string, string>>(new Map())

  useEffect(() => {
    return () => {
      previewAudioRef.current?.pause()
      for (const url of previewUrlCacheRef.current.values()) URL.revokeObjectURL(url)
    }
  }, [])

  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      setError(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const requestId = ++requestIdRef.current
    const timer = setTimeout(() => {
      window.api.store
        .search(query)
        .then((found) => {
          if (requestIdRef.current !== requestId) return
          setResults(found)
          setLoading(false)
        })
        .catch((err: unknown) => {
          if (requestIdRef.current !== requestId) return
          setError(err instanceof Error ? err.message : 'Search failed.')
          setLoading(false)
        })
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  async function togglePreview(result: StoreSearchResult): Promise<void> {
    if (previewingPath === result.mp3Path) {
      previewAudioRef.current?.pause()
      setPreviewingPath(null)
      return
    }
    previewAudioRef.current?.pause()
    try {
      let url = previewUrlCacheRef.current.get(result.mp3Path)
      if (!url) {
        const bytes = await window.api.store.preview(result.mp3Path)
        const buffer = bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength
        ) as ArrayBuffer
        const blob = new Blob([buffer], { type: 'audio/mpeg' })
        url = URL.createObjectURL(blob)
        previewUrlCacheRef.current.set(result.mp3Path, url)
      }
      const audioEl = new Audio(url)
      previewAudioRef.current = audioEl
      audioEl.addEventListener('ended', () => setPreviewingPath(null))
      setPreviewingPath(result.mp3Path)
      await audioEl.play()
    } catch {
      setPreviewingPath(null)
      setError("Couldn't preview that sound.")
    }
  }

  async function handleDownload(result: StoreSearchResult): Promise<void> {
    setDownloadingPath(result.mp3Path)
    setError(null)
    try {
      await downloadStoreSound(result)
      setDownloadedPaths((prev) => new Set(prev).add(result.mp3Path))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.')
    } finally {
      setDownloadingPath(null)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Header + Search */}
      <div className="border-b border-line-subtle bg-canvas px-6 py-5">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-ink-primary">Sound Store</h1>
              <p className="mt-0.5 text-xs text-ink-muted">
                Search MyInstants, preview clips, and add them straight to your Store folder.
              </p>
            </div>
          </div>

          <div className="relative mt-4">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.75}
            />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sound effects, memes, reactions…"
              className="h-11 w-full rounded-xl border border-line bg-surface-well pl-10 pr-10 text-sm text-ink-primary placeholder:text-ink-muted outline-none transition-colors focus:border-accent"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted hover:text-ink-primary"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
          </div>

          {/* Quick-try tags */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium text-ink-muted">Try:</span>
            {QUICK_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setQuery(tag)}
                className={`pressable rounded-full border px-2.5 py-1 text-xs transition-colors ${
                  query.toLowerCase() === tag
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink-primary'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results area */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="mx-auto max-w-3xl">
          {error && (
            <div className="mb-4 rounded-xl border border-danger/35 bg-danger-soft px-4 py-3 text-xs text-danger">
              {error}
            </div>
          )}

          {loading && (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-14 animate-pulse rounded-xl border border-line-subtle bg-surface"
                />
              ))}
            </div>
          )}

          {!loading && !query.trim() && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface text-ink-muted">
                <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-ink-primary">
                Find sounds in seconds
              </h3>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-muted">
                Type a keyword above or pick one of the popular tags to preview and download clips.
              </p>
            </div>
          )}

          {!loading && query.trim() && results.length === 0 && !error && (
            <div className="py-16 text-center text-sm text-ink-muted">
              No sounds found for "{query}". Try a shorter keyword.
            </div>
          )}

          {!loading && results.length > 0 && (
            <ul className="flex flex-col gap-2">
              {results.map((result) => {
                const downloaded = downloadedPaths.has(result.mp3Path)
                const downloading = downloadingPath === result.mp3Path
                const previewing = previewingPath === result.mp3Path
                return (
                  <li
                    key={result.mp3Path}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                      previewing
                        ? 'border-accent bg-accent-soft'
                        : 'border-line bg-surface hover:border-line-strong'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void togglePreview(result)}
                      title={previewing ? 'Stop preview' : 'Preview sound'}
                      aria-label={previewing ? `Stop ${result.title}` : `Preview ${result.title}`}
                      className={`pressable flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                        previewing
                          ? 'border-accent bg-accent-fill text-accent-ink'
                          : 'border-line bg-surface-well text-ink-primary hover:border-line-strong'
                      }`}
                    >
                      {previewing ? (
                        <Square className="h-3.5 w-3.5" fill="currentColor" strokeWidth={0} />
                      ) : (
                        <Play
                          className="h-3.5 w-3.5 translate-x-[0.5px]"
                          fill="currentColor"
                          strokeWidth={0}
                        />
                      )}
                    </button>

                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink-primary">
                      {result.title}
                    </span>

                    <button
                      type="button"
                      onClick={() => void handleDownload(result)}
                      disabled={downloading || downloaded}
                      className={`pressable inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium transition-colors disabled:cursor-not-allowed ${
                        downloaded
                          ? 'border border-live/30 bg-live-soft text-live'
                          : 'bg-accent-fill text-accent-ink hover:bg-accent-hover disabled:opacity-60'
                      }`}
                    >
                      {downloaded ? (
                        <>
                          <Check className="h-3.5 w-3.5" strokeWidth={2} />
                          <span>Added</span>
                        </>
                      ) : downloading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                          <span>Adding…</span>
                        </>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Add</span>
                        </>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
