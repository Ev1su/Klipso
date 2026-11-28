import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile, toBlobURL } from '@ffmpeg/util'
import type { AIHighlight, SubtitleColor } from '../types'
import { generateTikTokAssSubtitles } from './subtitleService'

export type Template = 'blur-bg' | 'webcam-top'
export type WebcamCorner = 'tl' | 'tr' | 'bl' | 'br'

export interface RenderSettings {
  template: Template
  webcamCorner?: WebcamCorner
  uniqualize: boolean
  batchSplit: boolean
  segmentDuration: 30 | 45 | 58
  plan: 'free' | 'pro'
  watermark?: boolean
  videoDuration?: number
  clipMode?: 'ai-highlights' | 'batch-split'
  burnSubtitles?: boolean
  subtitleColor?: SubtitleColor
  highlights?: AIHighlight[]
  hasAudio?: boolean
}

export interface RenderResult {
  blob: Blob
  filename: string
  url: string
  title?: string
  viralityScore?: number
}

export interface ProgressInfo {
  ratio: number
  stage: string
  current: number
  total: number
}

let ffmpegInstance: FFmpeg | null = null
let isCancelled = false
const logBuffer: string[] = []

export async function loadFFmpeg(onProgress?: (p: ProgressInfo) => void): Promise<FFmpeg> {
  if (ffmpegInstance?.loaded) return ffmpegInstance
  const ff = new FFmpeg()

  ff.on('log', ({ message }) => {
    logBuffer.push(message)
    if (logBuffer.length > 50) logBuffer.shift()
    console.log('[FFmpeg]', message)
  })

  if (onProgress) {
    ff.on('progress', ({ progress }) => {
      onProgress({ ratio: Math.min(1, Math.max(0, progress)), stage: 'Загрузка ядра FFmpeg…', current: 0, total: 0 })
    })
  }

  const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm'
  await ff.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  })
  ffmpegInstance = ff
  return ff
}

export function cancelRender() {
  isCancelled = true
  if (ffmpegInstance) {
    try {
      ffmpegInstance.terminate()
    } catch {}
    ffmpegInstance = null
  }
}

/**
 * Rapidly extracts a lightweight mono 16kHz MP3 (~32kbps)
 * for fast AI transcription via Groq Whisper API.
 */
export async function extractLightweightAudio(
  file: File,
  onProgress?: (p: ProgressInfo) => void
): Promise<Blob> {
  const ff = await loadFFmpeg(onProgress)
  const inputName = 'extract_src.mp4'
  const outputName = 'audio.mp3'

  if (onProgress) {
    onProgress({ ratio: 0.1, stage: 'Загрузка видео для AI-анализа…', current: 0, total: 1 })
  }

  await ff.writeFile(inputName, await fetchFile(file))

  const args = [
    '-i', inputName,
    '-vn',
    '-ac', '1',
    '-ar', '16000',
    '-b:a', '32k',
    '-y',
    outputName,
  ]

  if (onProgress) {
    onProgress({ ratio: 0.4, stage: 'Извлечение аудио (16kHz mono, 32kbps)…', current: 0, total: 1 })
  }

  const exitCode = await ff.exec(args)
  if (exitCode !== 0) {
    const errorTail = logBuffer.slice(-8).join(' | ')
    throw new Error(`Не удалось извлечь аудиодорожку: код ${exitCode} (${errorTail})`)
  }

  const data = await ff.readFile(outputName)
  const audioBlob = new Blob([data as BlobPart], { type: 'audio/mp3' })

  try { await ff.deleteFile(inputName) } catch {}
  try { await ff.deleteFile(outputName) } catch {}

  if (onProgress) {
    onProgress({ ratio: 1, stage: 'Аудио успешно извлечено!', current: 1, total: 1 })
  }

  return audioBlob
}

/**
 * Creates a clean semi-transparent Klipso watermark badge
 */
async function createWatermarkPng(text = 'KLIPSO'): Promise<Uint8Array> {
  const canvas = document.createElement('canvas')
  canvas.width = 160
  canvas.height = 48
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = 'rgba(8, 9, 14, 0.75)'
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.5)'
    ctx.lineWidth = 1.5

    const r = 10
    ctx.beginPath()
    ctx.roundRect(4, 4, 152, 40, r)
    ctx.fill()
    ctx.stroke()

    ctx.font = '900 20px system-ui, -apple-system, sans-serif'
    const grad = ctx.createLinearGradient(16, 0, 140, 0)
    grad.addColorStop(0, '#8B5CF6')
    grad.addColorStop(0.5, '#06B6D4')
    grad.addColorStop(1, '#22D3EE')
    ctx.fillStyle = grad
    ctx.shadowColor = 'rgba(6, 182, 212, 0.8)'
    ctx.shadowBlur = 8
    ctx.fillText(text, 26, 31)
  }
  return new Promise((resolve) => {
    canvas.toBlob(async (blob) => {
      if (blob) {
        const buf = await blob.arrayBuffer()
        resolve(new Uint8Array(buf))
      } else {
        resolve(new Uint8Array())
      }
    }, 'image/png')
  })
}

function buildFilterComplex(
  settings: RenderSettings,
  withWatermark: boolean,
  withSubtitles: boolean
): { filter: string; outLabel: string } {
  const { template, webcamCorner, uniqualize } = settings

  const outW = settings.plan === 'pro' ? 1080 : 720
  const outH = settings.plan === 'pro' ? 1920 : 1280
  const topH = Math.floor(outH / 3)
  const botH = outH - topH

  const steps: string[] = []

  // Pre-filters: ensure square pixel aspect ratio (setsar=1)
  // If uniqualize is active, apply speed 1.01x, slight contrast/saturation and 1.015x zoom crop
  const preFilters = uniqualize
    ? 'setpts=PTS/1.01,eq=contrast=1.02:saturation=1.03,crop=in_w*0.985:in_h*0.985,setsar=1'
    : 'setsar=1'

  if (template === 'blur-bg') {
    // 1. Split into 2 streams so background and foreground each consume one
    steps.push(`[0:v]${preFilters},split=2[v_bg][v_fg]`)

    // 2. Background: scale to cover entire vertical frame, crop excess from center, apply boxblur
    steps.push(`[v_bg]scale=${outW}:${outH}:force_original_aspect_ratio=increase,crop=${outW}:${outH},boxblur=25:5[bg]`)

    // 3. Foreground: scale strictly to target width while preserving original 16:9 aspect ratio (height -2)
    steps.push(`[v_fg]scale=${outW}:-2[fg]`)

    // 4. Overlay foreground centered on blurred background
    steps.push(`[bg][fg]overlay=(W-w)/2:(H-h)/2[base_comp]`)
  } else {
    // webcam-top: crop chosen corner for webcam (top 1/3) and use main video for gameplay (bottom 2/3)
    const cornerX = (webcamCorner === 'tr' || webcamCorner === 'br') ? '(in_w/2)' : '0'
    const cornerY = (webcamCorner === 'bl' || webcamCorner === 'br') ? '(in_h/2)' : '0'

    steps.push(`[0:v]${preFilters},split=2[v_webcam][v_gameplay]`)
    steps.push(`[v_webcam]crop=min(in_w\\,in_h)/2:min(in_w\\,in_h)/2:${cornerX}:${cornerY},scale=${outW}:${topH}:force_original_aspect_ratio=increase,crop=${outW}:${topH}[webcam]`)
    steps.push(`[v_gameplay]scale=${outW}:${botH}:force_original_aspect_ratio=increase,crop=${outW}:${botH}[gameplay]`)
    steps.push(`[webcam][gameplay]vstack=inputs=2[base_comp]`)
  }

  let currentLabel = '[base_comp]'

  // Dynamic TikTok subtitles filter
  if (withSubtitles) {
    steps.push(`${currentLabel}ass=subtitles.ass:fontsdir=/[subbed]`)
    currentLabel = '[subbed]'
  }

  // Watermark overlay
  if (withWatermark) {
    steps.push(`${currentLabel}[1:v]overlay=W-w-24:H-h-36:eof_action=repeat[final_out]`)
    return { filter: steps.join(';'), outLabel: '[final_out]' }
  } else {
    return { filter: steps.join(';'), outLabel: currentLabel }
  }
}

export async function renderClips(
  file: File,
  settings: RenderSettings,
  onProgress: (p: ProgressInfo) => void
): Promise<RenderResult[]> {
  isCancelled = false
  logBuffer.length = 0

  const ff = await loadFFmpeg(onProgress)

  const inputName = 'input.mp4'
  const watermarkName = 'watermark.png'
  const hasWatermark = settings.watermark ?? (settings.plan === 'free')
  const shouldBurnSubtitles = Boolean(settings.burnSubtitles)

  onProgress({ ratio: 0, stage: 'Загрузка видео в память браузера…', current: 0, total: 1 })
  await ff.writeFile(inputName, await fetchFile(file))

  if (hasWatermark) {
    const wmBytes = await createWatermarkPng('KLIPSO')
    await ff.writeFile(watermarkName, wmBytes)
  }

  // Pre-load font for subtitles
  if (shouldBurnSubtitles) {
    try {
      const fontRes = await fetch('/fonts/Montserrat-Bold.ttf')
      if (fontRes.ok) {
        const fontBuf = await fontRes.arrayBuffer()
        await ff.writeFile('Montserrat-Bold.ttf', new Uint8Array(fontBuf))
      }
    } catch (e) {
      console.warn('[Klipso] Could not preload font:', e)
    }
  }

  // Probe audio stream existence from logs to prevent atempo errors on video without sound
  let hasAudioStream = settings.hasAudio ?? false
  try {
    await ff.exec(['-i', inputName])
    const logsText = logBuffer.join('\n')
    hasAudioStream = logsText.includes('Audio:')
  } catch {}

  const results: RenderResult[] = []
  const fps = settings.plan === 'pro' ? 60 : 30
  const bitrate = settings.plan === 'pro' ? '8M' : '4M'
  const outW = settings.plan === 'pro' ? 1080 : 720
  const outH = settings.plan === 'pro' ? 1920 : 1280

  interface Segment {
    start?: number
    duration?: number
    title?: string
    viralityScore?: number
    subtitlesAss?: string
  }

  const segments: Segment[] = []

  if (settings.clipMode === 'ai-highlights' && settings.highlights && settings.highlights.length > 0) {
    const selectedHighlights = settings.highlights.filter((h) => h.selected)
    for (const h of selectedHighlights) {
      let subAss: string | undefined
      if (shouldBurnSubtitles && h.words && h.words.length > 0) {
        subAss = generateTikTokAssSubtitles(
          h.words,
          h.start,
          h.end,
          { width: outW, height: outH },
          settings.subtitleColor || 'yellow'
        )
      }
      segments.push({
        start: h.start,
        duration: Math.max(1, h.end - h.start),
        title: h.title,
        viralityScore: h.viralityScore,
        subtitlesAss: subAss,
      })
    }
  } else if (settings.batchSplit) {
    const duration = settings.videoDuration || 60
    const segDur = settings.segmentDuration
    const segCount = Math.max(1, Math.ceil(duration / segDur))
    for (let i = 0; i < segCount; i++) {
      const start = i * segDur
      const dur = Math.min(segDur, duration - start)
      if (dur > 0) {
        segments.push({ start, duration: dur, title: `Клип #${i + 1} (${dur}с)` })
      }
    }
  } else {
    segments.push({ title: 'Полный клип 9:16' })
  }

  const total = segments.length

  try {
    for (let i = 0; i < segments.length; i++) {
      if (isCancelled) break
      const seg = segments[i]
      const outName = `out_${i}.mp4`

      onProgress({ ratio: i / total, stage: `Рендер клипа ${i + 1}/${total}…`, current: i + 1, total })

      const hasSubtitlesForThisClip = Boolean(shouldBurnSubtitles && seg.subtitlesAss)
      if (hasSubtitlesForThisClip && seg.subtitlesAss) {
        await ff.writeFile('subtitles.ass', new TextEncoder().encode(seg.subtitlesAss))
      }

      let filterComplexObj = buildFilterComplex(settings, hasWatermark, hasSubtitlesForThisClip)

      const runFfmpeg = async (filter: string, outLabel: string) => {
        const args: string[] = []
        if (seg.start !== undefined) {
          args.push('-ss', String(seg.start))
        }
        args.push('-i', inputName)

        if (hasWatermark) {
          args.push('-i', watermarkName)
        }

        if (seg.duration !== undefined) {
          args.push('-t', String(seg.duration))
        }

        // Only apply atempo if audio stream is confirmed present
        const audioArgs: string[] = []
        if (hasAudioStream) {
          audioArgs.push('-map', '0:a?')
          if (settings.uniqualize) {
            audioArgs.push('-af', 'atempo=1.01')
          }
          audioArgs.push('-c:a', 'aac', '-b:a', '128k')
        }

        args.push(
          '-filter_complex', filter,
          '-map', outLabel,
          ...audioArgs,
          '-c:v', 'libx264',
          '-preset', 'ultrafast',
          '-crf', '20',
          '-b:v', bitrate,
          '-maxrate', bitrate,
          '-bufsize', settings.plan === 'pro' ? '16M' : '8M',
          '-pix_fmt', 'yuv420p',
          '-r', String(fps),
          '-map_metadata', '-1',
          '-movflags', '+faststart',
          '-y',
          outName
        )

        return ff.exec(args)
      }

      ff.on('progress', ({ progress }) => {
        const segRatio = (i + Math.min(1, Math.max(0, progress))) / total
        onProgress({ ratio: segRatio, stage: `Рендер клипа ${i + 1}/${total}…`, current: i + 1, total })
      })

      let exitCode = await runFfmpeg(filterComplexObj.filter, filterComplexObj.outLabel)

      // Fallback: If ass filter failed (libass not in core build), retry cleanly without ass filter
      if (exitCode !== 0 && hasSubtitlesForThisClip) {
        console.warn('[Klipso] ASS filter not supported in this FFmpeg core build. Retrying without burned subtitles...')
        filterComplexObj = buildFilterComplex(settings, hasWatermark, false)
        exitCode = await runFfmpeg(filterComplexObj.filter, filterComplexObj.outLabel)
      }

      if (exitCode !== 0) {
        const tail = logBuffer.slice(-10).join(' \n')
        throw new Error(`FFmpeg завершился с кодом ${exitCode}: ${tail}`)
      }

      if (!isCancelled) {
        const data = await ff.readFile(outName)
        const blob = new Blob([data as BlobPart], { type: 'video/mp4' })
        const url = URL.createObjectURL(blob)
        results.push({
          blob,
          filename: `klipso_${i + 1}.mp4`,
          url,
          title: seg.title,
          viralityScore: seg.viralityScore,
        })
      }

      try { await ff.deleteFile(outName) } catch {}
      if (hasSubtitlesForThisClip) {
        try { await ff.deleteFile('subtitles.ass') } catch {}
      }
    }
  } catch (err: unknown) {
    const errorDetails = logBuffer.slice(-8).join(' | ')
    const msg = err instanceof Error ? err.message : 'Неизвестная ошибка'
    console.error('[Klipso Render Error]', msg, errorDetails)
    throw new Error(`${msg}${errorDetails ? ` (${errorDetails})` : ''}`)
  } finally {
    try { await ff.deleteFile(inputName) } catch {}
    if (hasWatermark) {
      try { await ff.deleteFile(watermarkName) } catch {}
    }
    if (shouldBurnSubtitles) {
      try { await ff.deleteFile('Montserrat-Bold.ttf') } catch {}
    }
  }

  onProgress({ ratio: 1, stage: 'Готово!', current: total, total })
  return results
}
