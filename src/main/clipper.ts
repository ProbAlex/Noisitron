import { spawn, type ChildProcess } from 'child_process'
import {
  DEFAULT_CLIP_DURATION_SECONDS,
  type ClipAudioSource,
  type ClipStatus
} from '../shared/types'
import { resolveDefaultSink, resolveDefaultSource, VIRTUAL_SINK_NAME, VIRTUAL_SOURCE_NAME } from './audio'

/**
 * Rolling audio-only circular buffer for "clip what just happened".
 *
 * Uses `parec` (from pulseaudio-utils / pipewire-pulse, already required for pactl/denoise)
 * to continuously capture stereo 48 kHz 16-bit PCM into a fixed-size in-memory ring buffer
 * (~5.76 MB for 30s). When the user triggers the clip keybind (or `--clip`), we snapshot
 * the buffer and prepend a 44-byte RIFF/WAVE header — instant, lossless, zero extra deps.
 */

const SAMPLE_RATE = 48000
const CHANNELS = 2
const BYTES_PER_SAMPLE = 2
const FRAME_BYTES = CHANNELS * BYTES_PER_SAMPLE
const BYTES_PER_SECOND = SAMPLE_RATE * FRAME_BYTES
const LATENCY_MSEC = 50
const MIN_CLIP_BYTES = Math.floor(BYTES_PER_SECOND * 0.1)

/** Fixed-capacity circular buffer aligned to stereo 16-bit PCM frame boundaries. */
export class PcmRingBuffer {
  private buf: Buffer
  private writePos = 0
  private filled = 0
  private leftover: Buffer = Buffer.alloc(0)

  constructor(durationSeconds: number) {
    this.buf = Buffer.alloc(PcmRingBuffer.capacityFor(durationSeconds))
  }

  private static capacityFor(durationSeconds: number): number {
    const safeSec = Math.max(1, Math.min(300, Math.round(durationSeconds)))
    return safeSec * BYTES_PER_SECOND
  }

  get capacity(): number {
    return this.buf.length
  }

  get filledBytes(): number {
    return this.filled
  }

  get bufferedSeconds(): number {
    return this.filled / BYTES_PER_SECOND
  }

  write(chunk: Buffer): void {
    if (chunk.length === 0) return
    const combined = this.leftover.length > 0 ? Buffer.concat([this.leftover, chunk]) : chunk
    const usable = combined.length - (combined.length % FRAME_BYTES)
    if (usable === 0) {
      this.leftover = Buffer.from(combined)
      return
    }
    this.leftover = usable < combined.length ? Buffer.from(combined.subarray(usable)) : Buffer.alloc(0)
    const data = combined.subarray(0, usable)

    const cap = this.buf.length
    if (data.length >= cap) {
      data.copy(this.buf, 0, data.length - cap, data.length)
      this.writePos = 0
      this.filled = cap
      return
    }

    const firstPart = Math.min(data.length, cap - this.writePos)
    data.copy(this.buf, this.writePos, 0, firstPart)
    if (firstPart < data.length) {
      data.copy(this.buf, 0, firstPart, data.length)
    }
    this.writePos = (this.writePos + data.length) % cap
    this.filled = Math.min(cap, this.filled + data.length)
  }

  /** Returns a contiguous oldest-to-newest copy of all buffered PCM samples. */
  snapshot(): Buffer {
    if (this.filled === 0) return Buffer.alloc(0)
    if (this.filled < this.buf.length) {
      return Buffer.from(this.buf.subarray(0, this.filled))
    }
    const out = Buffer.allocUnsafe(this.buf.length)
    const tailLen = this.buf.length - this.writePos
    this.buf.copy(out, 0, this.writePos, this.buf.length)
    this.buf.copy(out, tailLen, 0, this.writePos)
    return out
  }

  /** Resizes the ring buffer while keeping the most recent audio intact. */
  resize(durationSeconds: number): void {
    const nextCap = PcmRingBuffer.capacityFor(durationSeconds)
    if (nextCap === this.buf.length) return
    const existing = this.snapshot()
    this.buf = Buffer.alloc(nextCap)
    this.writePos = 0
    this.filled = 0
    if (existing.length > 0) {
      const keep = existing.length > nextCap ? existing.subarray(existing.length - nextCap) : existing
      keep.copy(this.buf, 0, 0, keep.length)
      this.filled = keep.length
      this.writePos = keep.length % nextCap
    }
  }

  clear(): void {
    this.writePos = 0
    this.filled = 0
    this.leftover = Buffer.alloc(0)
  }
}

/** Mixes two stereo s16le PCM buffers aligned by their ends ("now") so minor startup
 *  differences or pauses between desktop monitor and microphone never drift out of sync. */
export function mixEndAlignedPcm16(a: Buffer, b: Buffer): Buffer {
  if (a.length === 0) return b
  if (b.length === 0) return a

  const len = Math.max(a.length, b.length)
  const out = Buffer.alloc(len)
  const aOffset = len - a.length
  const bOffset = len - b.length

  for (let i = 0; i < len; i += 2) {
    const sa = i >= aOffset ? a.readInt16LE(i - aOffset) : 0
    const sb = i >= bOffset ? b.readInt16LE(i - bOffset) : 0
    const sum = sa + sb
    out.writeInt16LE(sum > 32767 ? 32767 : sum < -32768 ? -32768 : sum, i)
  }
  return out
}

/** Wraps raw interleaved 16-bit PCM bytes in a standard RIFF/WAVE header. */
export function encodePcm16Wav(pcm: Buffer, sampleRate = SAMPLE_RATE, channels = CHANNELS): Buffer {
  const blockAlign = channels * BYTES_PER_SAMPLE
  const byteRate = sampleRate * blockAlign
  const header = Buffer.alloc(44)
  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(36 + pcm.length, 4)
  header.write('WAVE', 8, 'ascii')
  header.write('fmt ', 12, 'ascii')
  header.writeUInt32LE(16, 16) // PCM fmt chunk size
  header.writeUInt16LE(1, 20) // PCM format
  header.writeUInt16LE(channels, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(byteRate, 28)
  header.writeUInt16LE(blockAlign, 32)
  header.writeUInt16LE(BYTES_PER_SAMPLE * 8, 34)
  header.write('data', 36, 'ascii')
  header.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([header, pcm])
}

export interface ClipperConfig {
  enabled: boolean
  durationSeconds: number
  source: ClipAudioSource
  headphoneSinkName: string | null
  micSourceName: string | null
}

interface CaptureStream {
  device: string
  proc: ChildProcess
  ring: PcmRingBuffer
}

class AudioClipper {
  private config: ClipperConfig = {
    enabled: false,
    durationSeconds: DEFAULT_CLIP_DURATION_SECONDS,
    source: 'desktop',
    headphoneSinkName: null,
    micSourceName: null
  }
  private desktopStream: CaptureStream | null = null
  private micStream: CaptureStream | null = null
  private error: string | null = null
  private stopped = false
  private retries: number[] = []
  private retryTimer: ReturnType<typeof setTimeout> | null = null
  private queue: Promise<void> = Promise.resolve()
  private onStatusChange: ((status: ClipStatus) => void) | null = null

  setStatusChangeListener(cb: (status: ClipStatus) => void): void {
    this.onStatusChange = cb
  }

  getStatus(): ClipStatus {
    const active = this.desktopStream !== null || this.micStream !== null
    return {
      active,
      durationSeconds: this.config.durationSeconds,
      error: this.error
    }
  }

  private emitStatus(): void {
    this.onStatusChange?.(this.getStatus())
  }

  configure(next: Partial<ClipperConfig>): Promise<ClipStatus> {
    this.config = { ...this.config, ...next }
    if (next.enabled === true || next.source !== undefined || next.headphoneSinkName !== undefined || next.micSourceName !== undefined) {
      this.retries = []
      this.error = null
    }
    this.queue = this.queue.then(() => this.applyConfig(), () => this.applyConfig())
    return this.queue.then(() => this.getStatus())
  }

  refreshDevices(): Promise<ClipStatus> {
    if (!this.config.enabled || this.stopped) return Promise.resolve(this.getStatus())
    this.queue = this.queue.then(() => this.applyConfig(), () => this.applyConfig())
    return this.queue.then(() => this.getStatus())
  }

  private stopStream(stream: CaptureStream | null): void {
    if (!stream) return
    stream.proc.stdout?.removeAllListeners('data')
    stream.proc.removeAllListeners('exit')
    stream.proc.removeAllListeners('error')
    if (!stream.proc.killed) stream.proc.kill()
  }

  private spawnStream(
    kind: 'desktop' | 'mic',
    device: string,
    existingRing?: PcmRingBuffer
  ): CaptureStream {
    const ring = existingRing ?? new PcmRingBuffer(this.config.durationSeconds)
    ring.resize(this.config.durationSeconds)

    const proc = spawn(
      'parec',
      [
        '-d',
        device,
        '--format=s16le',
        `--rate=${SAMPLE_RATE}`,
        `--channels=${CHANNELS}`,
        `--latency-msec=${LATENCY_MSEC}`,
        '--raw',
        '--client-name=Noisitron',
        `--stream-name=Noisitron clip (${kind})`
      ],
      { stdio: ['ignore', 'pipe', 'ignore'] }
    )

    const stream: CaptureStream = { device, proc, ring }
    proc.stdout?.on('data', (chunk: Buffer) => {
      ring.write(chunk)
    })

    const onDied = (reason: string): void => {
      if (this.stopped) return
      if (kind === 'desktop' && this.desktopStream === stream) this.desktopStream = null
      if (kind === 'mic' && this.micStream === stream) this.micStream = null
      this.handleStreamDied(kind, reason)
    }
    proc.on('exit', (code) => onDied(`parec exited (${code ?? 'signal'})`))
    proc.on('error', (err) => onDied(err.message))
    return stream
  }

  private handleStreamDied(kind: 'desktop' | 'mic', reason: string): void {
    if (!this.config.enabled || this.stopped) return
    const now = Date.now()
    this.retries = this.retries.filter((t) => now - t < 60_000)
    this.retries.push(now)
    if (this.retries.length > 3) {
      this.error = `Clip capture (${kind}) stopped: ${reason}.`
      this.emitStatus()
      return
    }
    if (this.retryTimer) clearTimeout(this.retryTimer)
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null
      void this.refreshDevices()
    }, 1000)
  }

  private async resolveTargets(): Promise<{ desktopDevice: string | null; micDevice: string | null }> {
    const wantDesktop = this.config.source === 'desktop' || this.config.source === 'both'
    const wantMic = this.config.source === 'mic' || this.config.source === 'both'

    let desktopDevice: string | null = null
    if (wantDesktop) {
      const sink =
        this.config.headphoneSinkName && this.config.headphoneSinkName !== VIRTUAL_SINK_NAME
          ? this.config.headphoneSinkName
          : await resolveDefaultSink()
      desktopDevice = sink ? `${sink}.monitor` : null
    }

    let micDevice: string | null = null
    if (wantMic) {
      const mic =
        this.config.micSourceName &&
        this.config.micSourceName !== VIRTUAL_SOURCE_NAME &&
        !this.config.micSourceName.endsWith('.monitor')
          ? this.config.micSourceName
          : await resolveDefaultSource()
      micDevice = mic
    }

    return { desktopDevice, micDevice }
  }

  private async applyConfig(): Promise<void> {
    if (this.stopped || !this.config.enabled) {
      this.stopStream(this.desktopStream)
      this.stopStream(this.micStream)
      this.desktopStream = null
      this.micStream = null
      this.error = null
      this.emitStatus()
      return
    }

    const { desktopDevice, micDevice } = await this.resolveTargets()

    // Resize existing rings cleanly if duration changed
    this.desktopStream?.ring.resize(this.config.durationSeconds)
    this.micStream?.ring.resize(this.config.durationSeconds)

    // Desktop monitor stream
    if (desktopDevice) {
      if (!this.desktopStream || this.desktopStream.device !== desktopDevice) {
        const prevRing = this.desktopStream?.ring
        this.stopStream(this.desktopStream)
        this.desktopStream = this.spawnStream('desktop', desktopDevice, prevRing)
      }
    } else if (this.desktopStream) {
      this.stopStream(this.desktopStream)
      this.desktopStream = null
    }

    // Mic stream
    if (micDevice) {
      if (!this.micStream || this.micStream.device !== micDevice) {
        const prevRing = this.micStream?.ring
        this.stopStream(this.micStream)
        this.micStream = this.spawnStream('mic', micDevice, prevRing)
      }
    } else if (this.micStream) {
      this.stopStream(this.micStream)
      this.micStream = null
    }

    if (!this.desktopStream && !this.micStream) {
      this.error =
        this.config.source === 'mic'
          ? 'No microphone found to record clips from.'
          : 'No audio output device found to record clips from.'
    } else {
      this.error = null
    }

    this.emitStatus()
  }

  captureWav(): { wav: Buffer; durationSeconds: number } | { error: string } {
    if (!this.config.enabled || (!this.desktopStream && !this.micStream)) {
      return { error: 'Instant clip buffer is not active. Enable it in Settings first.' }
    }

    let pcm: Buffer
    if (this.config.source === 'both') {
      const desktopPcm = this.desktopStream?.ring.snapshot() ?? Buffer.alloc(0)
      const micPcm = this.micStream?.ring.snapshot() ?? Buffer.alloc(0)
      pcm = mixEndAlignedPcm16(desktopPcm, micPcm)
    } else if (this.config.source === 'mic') {
      pcm = this.micStream?.ring.snapshot() ?? Buffer.alloc(0)
    } else {
      pcm = this.desktopStream?.ring.snapshot() ?? Buffer.alloc(0)
    }

    if (pcm.length < MIN_CLIP_BYTES) {
      return { error: 'Audio clip buffer is still warming up — try again in a second.' }
    }

    const durationSeconds = pcm.length / BYTES_PER_SECOND
    return { wav: encodePcm16Wav(pcm), durationSeconds }
  }

  stop(): void {
    this.stopped = true
    if (this.retryTimer) {
      clearTimeout(this.retryTimer)
      this.retryTimer = null
    }
    this.stopStream(this.desktopStream)
    this.stopStream(this.micStream)
    this.desktopStream = null
    this.micStream = null
  }
}

export const audioClipper = new AudioClipper()
