import { useState } from 'react'
import { Sparkles, Check, Flame, Clock, Edit2, Volume2, Type } from 'lucide-react'
import type { AIHighlight } from '../types'

interface AIHighlightsPanelProps {
  highlights: AIHighlight[]
  onToggleHighlight: (id: string) => void
  onUpdateHighlight: (id: string, updates: Partial<AIHighlight>) => void
  onAnalyze: () => void
  isAnalyzing: boolean
  analyzeStage: string
  hasVideo: boolean
  speechDetected: boolean | null
}

export function AIHighlightsPanel({
  highlights,
  onToggleHighlight,
  onUpdateHighlight,
  onAnalyze,
  isAnalyzing,
  analyzeStage,
  hasVideo,
  speechDetected,
}: AIHighlightsPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [activeSubtitleId, setActiveSubtitleId] = useState<string | null>(null)

  const handleStartEdit = (h: AIHighlight) => {
    setEditingId(h.id)
    setEditTitle(h.title)
  }

  const handleSaveEdit = (id: string) => {
    if (editTitle.trim()) {
      onUpdateHighlight(id, { title: editTitle.trim() })
    }
    setEditingId(null)
  }

  const selectedCount = highlights.filter((h) => h.selected).length

  if (highlights.length === 0) {
    return (
      <div className="rounded-2xl cyber-card p-6 border border-[#27272A] shadow-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#8B5CF6]/20 to-[#06B6D4]/20 border border-[#06B6D4]/40 flex items-center justify-center text-[#06B6D4] shrink-0 box-glow-cyan">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-white">AI Поиск лучших моментов (OpusClip Mode)</h3>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-gradient-to-r from-[#8B5CF6]/30 to-[#06B6D4]/30 text-[#06B6D4] border border-[#06B6D4]/40">
                  AI v2.5
                </span>
              </div>
              <p className="text-xs text-[#A1A1AA] mt-1">
                Нейросеть проанализирует аудио через Whisper & Gemini, выделит 3–6 вирусных моментов и расставит TikTok-субтитры
              </p>
            </div>
          </div>

          <button
            onClick={onAnalyze}
            disabled={!hasVideo || isAnalyzing}
            className={`px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-2 shrink-0 cursor-pointer ${
              !hasVideo || isAnalyzing
                ? 'bg-[#1C1C22] text-[#52525B] cursor-not-allowed border border-[#27272A]'
                : 'btn-neon-glow text-white shadow-lg hover:scale-105'
            }`}
          >
            {isAnalyzing ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>{analyzeStage || 'Анализ...'}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Найти лучшие моменты (AI)</span>
              </>
            )}
          </button>
        </div>

        {isAnalyzing && (
          <div className="mt-4 pt-4 border-t border-[#27272A]/70 flex items-center gap-3 text-xs text-[#06B6D4]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#06B6D4] animate-ping" />
            <span>{analyzeStage || 'AI слушает аудио и выделяет вирусные клипы…'}</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="rounded-2xl cyber-card p-6 border border-[#27272A] shadow-2xl space-y-5 animate-fadeIn">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#27272A]/70">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-[#8B5CF6]/20 to-[#06B6D4]/20 border border-[#06B6D4]/30 text-[#06B6D4]">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-white">AI Хайлайты</h3>
              <span className="text-xs font-bold text-[#06B6D4] bg-[#06B6D4]/10 border border-[#06B6D4]/30 px-2 py-0.5 rounded-full">
                {selectedCount} из {highlights.length} выбрано
              </span>
              {speechDetected === false && (
                <span className="text-[10px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Volume2 className="w-3 h-3" /> Детектор экшена (без речи)
                </span>
              )}
            </div>
            <p className="text-xs text-[#A1A1AA]">
              Отредактируйте заголовки и выберите ролики для пакетного рендера
            </p>
          </div>
        </div>

        <button
          onClick={onAnalyze}
          disabled={isAnalyzing}
          className="text-xs font-bold text-[#A1A1AA] hover:text-[#06B6D4] transition-colors flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#27272A] hover:border-[#06B6D4]/40 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Пересканировать
        </button>
      </div>

      {/* Highlights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {highlights.map((h) => {
          const isHighVirality = h.viralityScore >= 90
          const durationSec = Math.round(h.end - h.start)
          const startMin = Math.floor(h.start / 60)
          const startSec = Math.floor(h.start % 60)
          const endMin = Math.floor(h.end / 60)
          const endSec = Math.floor(h.end % 60)
          const timecodeStr = `${startMin}:${startSec.toString().padStart(2, '0')} — ${endMin}:${endSec.toString().padStart(2, '0')}`

          return (
            <div
              key={h.id}
              className={`p-4 rounded-xl border transition-all duration-200 relative flex flex-col justify-between ${
                h.selected
                  ? 'bg-[#15151D] border-[#06B6D4]/50 shadow-[0_0_15px_-4px_rgba(6,182,212,0.2)]'
                  : 'bg-[#101014] border-[#27272A] opacity-60 hover:opacity-100'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <div
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black border ${
                        isHighVirality
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                          : 'bg-[#8B5CF6]/15 text-[#D8B4FE] border-[#8B5CF6]/40'
                      }`}
                    >
                      <Flame className="w-3 h-3" />
                      <span>{h.viralityScore}/100</span>
                    </div>

                    <div className="flex items-center gap-1 text-[11px] font-mono text-[#A1A1AA]">
                      <Clock className="w-3 h-3 text-[#06B6D4]" />
                      <span>{timecodeStr}</span>
                      <span className="text-[#71717A]">({durationSec}с)</span>
                    </div>
                  </div>

                  <button
                    onClick={() => onToggleHighlight(h.id)}
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                      h.selected
                        ? 'bg-[#06B6D4] border-[#06B6D4] text-black shadow-md'
                        : 'border-[#27272A] bg-[#1C1C22] text-transparent hover:border-[#06B6D4]/40'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </button>
                </div>

                <div className="mb-2">
                  {editingId === h.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(h.id)}
                        className="w-full px-2.5 py-1 text-xs bg-[#09090B] border border-[#06B6D4] rounded-lg text-white focus:outline-none"
                        autoFocus
                      />
                      <button
                        onClick={() => handleSaveEdit(h.id)}
                        className="px-2 py-1 text-xs bg-[#06B6D4] text-black font-bold rounded-lg cursor-pointer"
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <div className="group/title flex items-start justify-between gap-2">
                      <h4 className="text-sm font-extrabold text-white leading-snug">
                        {h.title}
                      </h4>
                      <button
                        onClick={() => handleStartEdit(h)}
                        title="Редактировать хук-заголовок"
                        className="text-[#71717A] hover:text-[#06B6D4] opacity-0 group-hover/title:opacity-100 transition-opacity p-0.5 cursor-pointer shrink-0"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-xs text-[#A1A1AA] leading-relaxed line-clamp-2">
                  {h.reason}
                </p>
              </div>

              {h.words && h.words.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-[#27272A]/70 flex items-center justify-between">
                  <span className="text-[11px] text-[#71717A] flex items-center gap-1">
                    <Type className="w-3 h-3 text-[#8B5CF6]" />
                    {h.words.filter((w) => w.end > h.start && w.start < h.end).length} слов субтитров
                  </span>
                  <button
                    onClick={() => setActiveSubtitleId(activeSubtitleId === h.id ? null : h.id)}
                    className="text-[11px] font-bold text-[#06B6D4] hover:underline cursor-pointer"
                  >
                    {activeSubtitleId === h.id ? 'Скрыть текст' : 'Текст субтитров'}
                  </button>
                </div>
              )}

              {activeSubtitleId === h.id && h.words && (
                <div className="mt-2 p-2.5 rounded-lg bg-[#09090B] border border-[#27272A] text-xs text-[#CBD5E1] max-h-24 overflow-y-auto leading-relaxed">
                  {h.words
                    .filter((w) => w.end > h.start && w.start < h.end)
                    .map((w) => w.word)
                    .join(' ')}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
