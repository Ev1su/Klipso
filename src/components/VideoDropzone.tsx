import { useCallback, useState, useRef } from 'react'
import { Upload, Film, AlertTriangle, X, ShieldCheck, PlayCircle } from 'lucide-react'

interface VideoDropzoneProps {
  onFileSelect: (file: File) => void
  file: File | null
  videoUrl: string | null
  onClear: () => void
}

const FILE_SIZE_LIMIT_MB = 800
const ACCEPTED_TYPES = ['video/mp4', 'video/quicktime', 'video/webm']

export function VideoDropzone({ onFileSelect, file, videoUrl, onClear }: VideoDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [videoMeta, setVideoMeta] = useState<{ duration: string; resolution: string } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const validateAndSelect = useCallback((f: File) => {
    setError(null)
    if (!ACCEPTED_TYPES.includes(f.type) && !f.name.match(/\.(mp4|mov|webm)$/i)) {
      setError('Неподдерживаемый формат. Допустимы: MP4, MOV, WebM')
      return
    }
    const sizeMB = f.size / 1024 / 1024
    if (sizeMB > FILE_SIZE_LIMIT_MB) {
      setError(`Файл слишком большой (${sizeMB.toFixed(0)} МБ). Лимит: ${FILE_SIZE_LIMIT_MB} МБ во избежание Out of Memory в браузере`)
      return
    }
    if (sizeMB > 500) {
      setError(`⚠️ Большой файл (${sizeMB.toFixed(0)} МБ). Обработка в WebAssembly может занять больше времени.`)
    }
    onFileSelect(f)
  }, [onFileSelect])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) validateAndSelect(f)
  }, [validateAndSelect])

  const handleVideoLoaded = useCallback(() => {
    const v = videoRef.current
    if (!v) return
    const mins = Math.floor(v.duration / 60)
    const secs = Math.floor(v.duration % 60)
    setVideoMeta({
      duration: `${mins}:${secs.toString().padStart(2, '0')}`,
      resolution: `${v.videoWidth}×${v.videoHeight}`,
    })
  }, [])

  if (file && videoUrl) {
    return (
      <div className="rounded-2xl cyber-card overflow-hidden border border-[#27272A] shadow-xl">
        <div className="relative group bg-black/90">
          <video
            ref={videoRef}
            src={videoUrl}
            controls
            className="w-full max-h-80 object-contain mx-auto"
            onLoadedMetadata={handleVideoLoaded}
          />
          <button
            onClick={onClear}
            title="Удалить видео"
            className="absolute top-3 right-3 p-2 rounded-xl bg-black/70 backdrop-blur-md text-white/80 hover:text-rose-400 hover:bg-rose-500/20 border border-white/10 transition-all opacity-0 group-hover:opacity-100 cursor-pointer shadow-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 flex flex-wrap items-center justify-between gap-3 bg-[#121215] border-t border-[#27272A]/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-[#8B5CF6]/20 to-[#06B6D4]/20 border border-[#06B6D4]/30 text-[#06B6D4] shrink-0">
              <Film className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{file.name}</p>
              <div className="flex items-center gap-2 mt-0.5 text-xs text-[#A1A1AA]">
                <span>{(file.size / 1024 / 1024).toFixed(1)} МБ</span>
                {videoMeta && (
                  <>
                    <span className="w-1 h-1 rounded-full bg-[#06B6D4]" />
                    <span className="text-[#06B6D4] font-medium">{videoMeta.duration}</span>
                    <span className="w-1 h-1 rounded-full bg-[#8B5CF6]" />
                    <span className="text-[#8B5CF6] font-medium">{videoMeta.resolution}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClear}
            className="text-xs font-semibold text-[#71717A] hover:text-rose-400 transition-colors shrink-0 px-2 py-1"
          >
            Заменить файл
          </button>
        </div>

        {error && (
          <div className="mx-4 mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-200">{error}</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-3.5">
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition-all duration-300 group ${
          isDragging
            ? 'border-[#06B6D4] bg-[#06B6D4]/5 box-glow-cyan scale-[1.01]'
            : 'border-[#27272A] hover:border-[#06B6D4]/50 bg-[#121215]/80 hover:bg-[#06B6D4]/[0.02]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) validateAndSelect(f) }}
        />

        <div className="absolute inset-0 bg-radial from-[#06B6D4]/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none rounded-2xl" />

        <div className={`mx-auto mb-4 w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300 relative ${
          isDragging
            ? 'bg-[#06B6D4]/20 text-[#06B6D4] scale-110'
            : 'bg-[#1C1C22] text-[#A1A1AA] group-hover:text-[#06B6D4] group-hover:scale-105 border border-[#27272A] group-hover:border-[#06B6D4]/40'
        }`}>
          <Upload className="w-7 h-7 transition-transform group-hover:-translate-y-0.5" />
        </div>

        <p className="text-base font-bold text-white mb-1 group-hover:text-[#F3F4F6] transition-colors">
          {isDragging ? 'Отпустите видео для загрузки' : 'Перетащите видео в эту область'}
        </p>
        <p className="text-xs text-[#A1A1AA]">или нажмите для выбора с устройства</p>
        <div className="inline-flex items-center gap-2 mt-3 px-3 py-1 rounded-full bg-[#1C1C22] border border-[#27272A] text-[11px] text-[#71717A]">
          <PlayCircle className="w-3.5 h-3.5 text-[#06B6D4]" />
          <span>MP4, MOV, WebM · До 800 МБ</span>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <p className="text-xs text-rose-300 font-medium">{error}</p>
        </div>
      )}

      <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#121215] border border-[#27272A]/70 text-xs text-[#A1A1AA]">
        <ShieldCheck className="w-4 h-4 text-[#06B6D4] shrink-0" />
        <p>
          <span className="text-white font-semibold">100% Локально:</span> Вся обработка происходит прямо в вашем браузере через WebAssembly без передачи видеофайла на сервер.
        </p>
      </div>
    </div>
  )
}
