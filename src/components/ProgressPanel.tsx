import { X, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import type { ProgressState } from '../types'

interface ProgressPanelProps {
  progress: ProgressState
  onCancel: () => void
  error: string | null
}

export function ProgressPanel({ progress, onCancel, error }: ProgressPanelProps) {
  const pct = Math.min(100, Math.max(0, Math.round(progress.ratio * 100)))

  return (
    <div className="rounded-2xl cyber-card p-5 space-y-4 border border-[#27272A] shadow-2xl relative overflow-hidden">
      <div className="absolute -top-12 -right-12 w-32 h-32 bg-[#06B6D4]/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-[#8B5CF6]/10 rounded-full blur-2xl pointer-events-none" />

      <div className="flex items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-[#1C1C22] border border-[#27272A] shrink-0">
            {error ? (
              <AlertCircle className="w-5 h-5 text-rose-400" />
            ) : progress.ratio >= 1 && !progress.active ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <Loader2 className="w-5 h-5 text-[#06B6D4] animate-spin" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">
              {error ? 'Сбой обработки' : progress.stage || 'Рендер видео...'}
            </p>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              {progress.total > 1 ? `Клип ${progress.current} из ${progress.total}` : 'WebAssembly FFmpeg Core'}
            </p>
          </div>
        </div>

        {progress.active && progress.ratio < 1 && !error && (
          <button
            onClick={onCancel}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-semibold text-rose-300 transition-all shrink-0 cursor-pointer shadow-sm"
          >
            <X className="w-3.5 h-3.5" />
            Отменить
          </button>
        )}
      </div>

      <div className="relative z-10 space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-[#A1A1AA]">Прогресс рендера</span>
          <span className="text-[#06B6D4] glow-cyan font-mono text-sm">{pct}%</span>
        </div>
        <div className="h-2.5 bg-[#09090B] rounded-full overflow-hidden border border-[#27272A]/70 p-0.5">
          <div
            className="h-full rounded-full transition-all duration-300 relative"
            style={{
              width: `${pct}%`,
              background: error
                ? '#F43F5E'
                : progress.ratio >= 1
                ? '#10B981'
                : 'linear-gradient(90deg, #8B5CF6 0%, #06B6D4 50%, #22D3EE 100%)',
              boxShadow: error ? '0 0 12px #F43F5E' : '0 0 14px rgba(6,182,212,0.6)',
            }}
          />
        </div>
      </div>

      {error && (
        <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3.5 py-2.5">
          {error}
        </p>
      )}
    </div>
  )
}
