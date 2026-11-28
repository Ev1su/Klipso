import { Monitor, Camera, Zap, SlidersHorizontal, Check, Sparkles, Type, Scissors } from 'lucide-react'
import type { RenderSettings as RS, WebcamCorner, SegmentDuration, SubtitleColor } from '../types'

interface RenderSettingsProps {
  settings: RS
  onChange: (s: RS) => void
  plan: 'free' | 'pro'
}

const CORNERS: { id: WebcamCorner; label: string }[] = [
  { id: 'tl', label: '↖ Лев. верх' },
  { id: 'tr', label: '↗ Прав. верх' },
  { id: 'bl', label: '↙ Лев. низ' },
  { id: 'br', label: '↘ Прав. низ' },
]

const DURATIONS: { value: SegmentDuration; label: string }[] = [
  { value: 30, label: '30 сек' },
  { value: 45, label: '45 сек' },
  { value: 58, label: '58 сек' },
]

const SUBTITLE_COLORS: { id: SubtitleColor; label: string; color: string }[] = [
  { id: 'yellow', label: 'Жёлтый', color: '#FFE600' },
  { id: 'green', label: 'Неон зелёный', color: '#10B981' },
  { id: 'cyan', label: 'Циан', color: '#06B6D4' },
]

function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  badge,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  description?: string
  badge?: string
}) {
  return (
    <div
      onClick={() => onChange(!checked)}
      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3.5 ${
        checked
          ? 'bg-gradient-to-r from-[#8B5CF6]/10 to-[#06B6D4]/10 border-[#06B6D4]/40 shadow-[0_0_15px_-4px_rgba(6,182,212,0.2)]'
          : 'bg-[#121215]/80 border-[#27272A] hover:border-[#27272A]/80'
      }`}
    >
      <div className="relative mt-0.5 shrink-0">
        <div
          className={`w-11 h-6 rounded-full transition-colors duration-200 ${
            checked ? 'bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4]' : 'bg-[#27272A]'
          }`}
        >
          <div
            className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform duration-200 mt-0.5 ml-0.5 ${
              checked ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </div>
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-bold text-white">{label}</p>
          {badge && (
            <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 text-[#8B5CF6]">
              {badge}
            </span>
          )}
        </div>
        {description && <p className="text-xs text-[#A1A1AA] mt-1 leading-relaxed">{description}</p>}
      </div>
    </div>
  )
}

export function RenderSettings({ settings, onChange, plan }: RenderSettingsProps) {
  return (
    <div className="space-y-5">
      {/* 1. Mode selector */}
      <div>
        <label className="text-xs font-bold text-[#A1A1AA] uppercase tracking-wider flex items-center gap-1.5 mb-2.5">
          <Sparkles className="w-3.5 h-3.5 text-[#06B6D4]" />
          Режим нарезки
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onChange({ ...settings, clipMode: 'ai-highlights', batchSplit: false })}
            className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border transition-all flex items-center justify-center gap-2 cursor-pointer ${
              settings.clipMode === 'ai-highlights'
                ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-[#06B6D4] box-glow-cyan'
                : 'border-[#27272A] bg-[#121215] text-[#A1A1AA] hover:border-[#06B6D4]/30'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Лучшие моменты
          </button>
          <button
            onClick={() => onChange({ ...settings, clipMode: 'batch-split', batchSplit: true })}
            className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border transition-all flex items-center justify-center gap-2 cursor-pointer ${
              settings.clipMode === 'batch-split'
                ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#D8B4FE] shadow-[0_0_12px_rgba(139,92,246,0.3)]'
                : 'border-[#27272A] bg-[#121215] text-[#A1A1AA] hover:border-[#8B5CF6]/30'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            По таймеру
          </button>
        </div>
      </div>

      {/* Segment duration selector */}
      {settings.clipMode === 'batch-split' && (
        <div className="p-3.5 rounded-xl bg-[#121215]/80 border border-[#27272A] space-y-2 animate-fadeIn">
          <label className="block text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider">
            Длина одного сегмента:
          </label>
          <div className="flex gap-2">
            {DURATIONS.map((d) => (
              <button
                key={d.value}
                onClick={() => onChange({ ...settings, segmentDuration: d.value })}
                className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  settings.segmentDuration === d.value
                    ? 'border-[#8B5CF6] bg-[#8B5CF6]/20 text-[#D8B4FE] shadow-[0_0_12px_rgba(139,92,246,0.35)]'
                    : 'border-[#27272A] text-[#A1A1AA] hover:border-[#8B5CF6]/40'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. TikTok Dynamic Subtitles */}
      <div className="space-y-2.5">
        <ToggleSwitch
          checked={settings.burnSubtitles}
          onChange={(v) => onChange({ ...settings, burnSubtitles: v })}
          label="Динамичные TikTok-субтитры"
          badge="Karaoke ASS"
          description="Пословная подсветка активного слова, шрифт Montserrat Bold, чёрная обводка в нижней трети 9:16"
        />

        {settings.burnSubtitles && (
          <div className="p-3 rounded-xl bg-[#121215]/80 border border-[#27272A] space-y-2 animate-fadeIn">
            <label className="block text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider flex items-center gap-1.5">
              <Type className="w-3 h-3 text-[#06B6D4]" />
              Цвет подсветки активного слова:
            </label>
            <div className="flex gap-2">
              {SUBTITLE_COLORS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onChange({ ...settings, subtitleColor: c.id })}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    settings.subtitleColor === c.id
                      ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-white shadow-sm'
                      : 'border-[#27272A] text-[#A1A1AA] hover:border-[#06B6D4]/30'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Template selection */}
      <div>
        <label className="text-xs font-bold text-[#A1A1AA] uppercase tracking-wider flex items-center gap-1.5 mb-2.5">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#06B6D4]" />
          Шаблон формата 9:16
        </label>

        <div className="grid grid-cols-1 gap-2.5">
          {/* Option 1: Blur background */}
          <div
            onClick={() => onChange({ ...settings, template: 'blur-bg' })}
            className={`relative p-3.5 rounded-xl border transition-all cursor-pointer flex items-center gap-3.5 ${
              settings.template === 'blur-bg'
                ? 'bg-[#15151E] border-[#06B6D4] box-glow-cyan'
                : 'bg-[#121215]/80 border-[#27272A] hover:border-[#06B6D4]/30'
            }`}
          >
            <div className="w-10 h-16 rounded-md border border-[#27272A] bg-[#09090B] flex flex-col items-center justify-center relative overflow-hidden shrink-0">
              <div className="absolute inset-0 bg-gradient-to-b from-[#8B5CF6]/30 to-[#06B6D4]/30 blur-[2px]" />
              <div className="w-full h-6 bg-[#06B6D4]/80 relative z-10 flex items-center justify-center">
                <Monitor className="w-3 h-3 text-black" />
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-white">Геймплей + размытый фон</p>
                {settings.template === 'blur-bg' && (
                  <span className="w-4 h-4 rounded-full bg-[#06B6D4] text-black flex items-center justify-center">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
              <p className="text-xs text-[#A1A1AA] mt-1">
                Видео 16:9 строго по центру, сверху и снизу — растянутая и размытая копия
              </p>
            </div>
          </div>

          {/* Option 2: Webcam top + Gameplay bottom */}
          <div
            onClick={() => onChange({ ...settings, template: 'webcam-top' })}
            className={`relative p-3.5 rounded-xl border transition-all cursor-pointer flex items-center gap-3.5 ${
              settings.template === 'webcam-top'
                ? 'bg-[#15151E] border-[#06B6D4] box-glow-cyan'
                : 'bg-[#121215]/80 border-[#27272A] hover:border-[#06B6D4]/30'
            }`}
          >
            <div className="w-10 h-16 rounded-md border border-[#27272A] bg-[#09090B] flex flex-col justify-between shrink-0 overflow-hidden">
              <div className="w-full h-5 bg-[#8B5CF6]/80 flex items-center justify-center border-b border-black/40">
                <Camera className="w-2.5 h-2.5 text-black" />
              </div>
              <div className="w-full h-11 bg-[#06B6D4]/80 flex items-center justify-center">
                <Monitor className="w-3 h-3 text-black" />
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-white">Вебка сверху + экран снизу</p>
                {settings.template === 'webcam-top' && (
                  <span className="w-4 h-4 rounded-full bg-[#06B6D4] text-black flex items-center justify-center">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
              <p className="text-xs text-[#A1A1AA] mt-1">
                Кроп вебки в верхнюю треть, геймплей в нижние 2/3 экрана
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Webcam Corner Selector */}
      {settings.template === 'webcam-top' && (
        <div className="p-3.5 rounded-xl bg-[#121215]/80 border border-[#27272A] space-y-2 animate-fadeIn">
          <label className="block text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider">
            Откуда вырезать веб-камеру из исходника:
          </label>
          <div className="grid grid-cols-2 gap-2">
            {CORNERS.map((c) => (
              <button
                key={c.id}
                onClick={() => onChange({ ...settings, webcamCorner: c.id })}
                className={`py-2 px-3 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  settings.webcamCorner === c.id
                    ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-[#06B6D4] shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                    : 'border-[#27272A] text-[#A1A1AA] hover:border-[#06B6D4]/40 hover:text-white'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 4. Uniqualization Toggle */}
      <ToggleSwitch
        checked={settings.uniqualize}
        onChange={(v) => onChange({ ...settings, uniqualize: v })}
        label="Уникализация под алгоритмы"
        badge="Anti-Shadowban"
        description="Микро-зум 1.015x, контраст +2%, насыщенность +3%, ускорение 1.01x и полная очистка метаданных"
      />

      {/* 5. Quality Badge */}
      <div className="p-4 rounded-xl bg-gradient-to-br from-[#121215] to-[#0D0D10] border border-[#27272A] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#A1A1AA] uppercase tracking-wider flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[#8B5CF6]" />
            Качество экспорта
          </span>
          <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-[#1C1C22] text-white border border-[#27272A]">
            {plan === 'pro' ? '1080×1920 (60fps, 8M)' : '720×1280 (30fps, 4M)'}
          </span>
        </div>

        <div className="pt-1 flex items-center justify-between text-xs">
          <span className="text-[#A1A1AA]">Водяной знак Klipso:</span>
          <span className={plan === 'pro' ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
            {plan === 'pro' ? 'Отключён ✓' : 'В углу (Free)'}
          </span>
        </div>
      </div>
    </div>
  )
}
