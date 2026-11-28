import { Download, Package, Film, Flame } from 'lucide-react'
import type { ClipResult } from '../types'

interface ResultsGalleryProps {
  results: ClipResult[]
  onDownloadAll: () => void
}

export function ResultsGallery({ results, onDownloadAll }: ResultsGalleryProps) {
  if (results.length === 0) return null

  return (
    <div className="rounded-2xl cyber-card p-6 border border-[#27272A] shadow-2xl space-y-5 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#27272A]/70">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-gradient-to-br from-[#8B5CF6]/20 to-[#06B6D4]/20 border border-[#06B6D4]/30 text-[#06B6D4]">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              Готовые клипы 9:16
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#06B6D4]/10 text-[#06B6D4] border border-[#06B6D4]/30">
                {results.length} шт
              </span>
            </h3>
            <p className="text-xs text-[#A1A1AA]">Адаптированы под TikTok, Instagram Reels и YouTube Shorts</p>
          </div>
        </div>

        {results.length > 1 && (
          <button
            onClick={onDownloadAll}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl btn-neon-glow text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            <Package className="w-4 h-4" />
            Скачать все клипы (ZIP)
          </button>
        )}
      </div>

      {/* Grid of 9:16 video cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {results.map((result, idx) => (
          <div
            key={result.id}
            className="rounded-xl bg-[#09090B] border border-[#27272A] hover:border-[#06B6D4]/60 transition-all duration-300 overflow-hidden group shadow-lg flex flex-col justify-between"
          >
            {/* 9:16 Container */}
            <div className="relative aspect-[9/16] max-h-84 w-full bg-black flex items-center justify-center overflow-hidden">
              <video
                src={result.url}
                className="w-full h-full object-contain"
                loop
                muted
                playsInline
                controls
              />
              <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-bold text-[#06B6D4]">
                #{idx + 1}
              </div>

              {result.viralityScore && (
                <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-emerald-500/30 text-[10px] font-bold text-emerald-300 flex items-center gap-1">
                  <Flame className="w-2.5 h-2.5" />
                  <span>{result.viralityScore}/100</span>
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="p-3 bg-[#121215] border-t border-[#27272A]/70 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#CBD5E1] truncate">
                {result.title || result.filename}
              </p>
              <a
                href={result.url}
                download={result.filename}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#06B6D4]/15 hover:bg-[#06B6D4]/25 border border-[#06B6D4]/35 text-[#06B6D4] text-xs font-bold transition-all shrink-0 hover:box-glow-cyan"
              >
                <Download className="w-3.5 h-3.5" />
                MP4
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
