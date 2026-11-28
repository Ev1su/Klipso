import { useState, useEffect, useCallback } from 'react'
import {
  Sparkles,
  Play,
  Film,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Layers,
  Wand2
} from 'lucide-react'

import { Header } from './components/Header'
import { VideoDropzone } from './components/VideoDropzone'
import { AIHighlightsPanel } from './components/AIHighlightsPanel'
import { RenderSettings } from './components/RenderSettings'
import { ProgressPanel } from './components/ProgressPanel'
import { ResultsGallery } from './components/ResultsGallery'
import { PricingModal } from './components/PricingModal'
import { AuthModal } from './components/AuthModal'

import type {
  Plan,
  RenderSettings as RS,
  AIHighlight,
  ClipResult,
  ProgressState
} from './types'

import {
  renderClips,
  extractLightweightAudio,
  cancelRender,
  type ProgressInfo
} from './services/ffmpegService'
import { detectAudioActionPeaks } from './services/audioPeakService'
import { downloadAllAsZip } from './services/zipService'
import {
  getCurrentUser,
  getDailyRenderCount,
  logRender,
  getDemoPlan,
  setDemoPlan,
  incrementDemoRenders,
  signOut
} from './lib/supabase'

const FREE_DAILY_LIMIT = 3

export default function App() {
  // Plan & User state
  const [plan, setPlan] = useState<Plan>(() => getDemoPlan())
  const [user, setUser] = useState<{ id: string; email: string; plan: Plan } | null>(null)
  const [dailyRenders, setDailyRenders] = useState<number>(0)

  // Modals
  const [isPricingOpen, setIsPricingOpen] = useState(false)
  const [isAuthOpen, setIsAuthOpen] = useState(false)

  // Video State
  const [file, setFile] = useState<File | null>(null)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [videoDuration, setVideoDuration] = useState<number>(0)

  // AI Highlights State
  const [highlights, setHighlights] = useState<AIHighlight[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analyzeStage, setAnalyzeStage] = useState('')
  const [speechDetected, setSpeechDetected] = useState<boolean | null>(null)

  // Render & Settings State
  const [settings, setSettings] = useState<RS>({
    template: 'blur-bg',
    webcamCorner: 'tr',
    uniqualize: true,
    batchSplit: false,
    segmentDuration: 30,
    clipMode: 'ai-highlights',
    burnSubtitles: true,
    subtitleColor: 'yellow',
    plan: getDemoPlan(),
  })

  // Rendering Progress & Results
  const [progress, setProgress] = useState<ProgressState>({
    active: false,
    ratio: 0,
    stage: '',
    current: 0,
    total: 0,
  })
  const [renderError, setRenderError] = useState<string | null>(null)
  const [results, setResults] = useState<ClipResult[]>([])

  // Load User & Daily Counts on mount
  const refreshUserAndCount = useCallback(async () => {
    try {
      const u = await getCurrentUser()
      if (u) {
        setUser(u)
        setPlan(u.plan)
        const count = await getDailyRenderCount(u.id)
        setDailyRenders(count)
      } else {
        const storedPlan = getDemoPlan()
        setPlan(storedPlan)
        const count = await getDailyRenderCount()
        setDailyRenders(count)
      }
    } catch {
      const storedPlan = getDemoPlan()
      setPlan(storedPlan)
      setDailyRenders(0)
    }
  }, [])

  useEffect(() => {
    refreshUserAndCount()
  }, [refreshUserAndCount])

  // Sync plan into settings
  useEffect(() => {
    setSettings((prev) => ({ ...prev, plan }))
  }, [plan])

  // Handle Video Selection
  const handleFileSelect = (selectedFile: File) => {
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl)
    }
    const newUrl = URL.createObjectURL(selectedFile)
    setFile(selectedFile)
    setVideoUrl(newUrl)
    setHighlights([])
    setSpeechDetected(null)
    setResults([])
    setRenderError(null)

    // Probe duration
    const tempVideo = document.createElement('video')
    tempVideo.preload = 'metadata'
    tempVideo.src = newUrl
    tempVideo.onloadedmetadata = () => {
      setVideoDuration(tempVideo.duration || 60)
    }
  }

  const handleClearVideo = () => {
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl)
    }
    setFile(null)
    setVideoUrl(null)
    setVideoDuration(0)
    setHighlights([])
    setSpeechDetected(null)
    setResults([])
    setRenderError(null)
  }

  // Handle Plan switching
  const handleActivatePlan = (newPlan: Plan) => {
    setPlan(newPlan)
    setDemoPlan(newPlan)
  }

  const handleToggleDevPlan = () => {
    const nextPlan = plan === 'free' ? 'pro' : 'free'
    setPlan(nextPlan)
    setDemoPlan(nextPlan)
  }

  // Handle AI Highlights Analysis
  const handleAnalyzeVideo = async () => {
    if (!file) return
    setIsAnalyzing(true)
    setAnalyzeStage('Конвертация легковесного аудио...')
    setRenderError(null)

    try {
      // 1. Extract audio
      const audioBlob = await extractLightweightAudio(file, (p) => {
        setAnalyzeStage(`${p.stage} (${Math.round(p.ratio * 100)}%)`)
      })

      setAnalyzeStage('Отправка аудио в Groq Whisper & Gemini 2.5...')

      let success = false

      // Try server endpoint
      try {
        const formData = new FormData()
        formData.append('audio', audioBlob, 'audio.mp3')

        const res = await fetch('/api/analyze', {
          method: 'POST',
          body: formData,
        })

        if (res.ok) {
          const data = await res.json()
          if (data.hasSpeech && Array.isArray(data.highlights) && data.highlights.length > 0) {
            setSpeechDetected(true)
            const mapped: AIHighlight[] = data.highlights.map((h: any, i: number) => ({
              id: `ai_${i + 1}_${Date.now()}`,
              start: Number(h.start) || 0,
              end: Number(h.end) || Math.min(videoDuration || 60, (Number(h.start) || 0) + 30),
              title: h.title || `Вирусный момент #${i + 1}`,
              viralityScore: Number(h.viralityScore) || 90,
              reason: h.reason || 'Динамичный и вовлекающий отрезок с речью',
              words: h.words || [],
              selected: true,
            }))
            setHighlights(mapped)
            setSettings((prev) => ({ ...prev, clipMode: 'ai-highlights' }))
            success = true
          }
        }
      } catch (err) {
        console.warn('[Klipso] Server analyze endpoint error or unavailable:', err)
      }

      // Fallback: Web Audio API amplitude / peak detection for speech-less gameplay or offline
      if (!success) {
        setAnalyzeStage('Анализ амплитуды звука через Web Audio API (Детектор экшена)...')
        const actionPeaks = await detectAudioActionPeaks(audioBlob, videoDuration || 60)
        setSpeechDetected(false)
        setHighlights(actionPeaks)
        setSettings((prev) => ({ ...prev, clipMode: 'ai-highlights' }))
      }
    } catch (err: unknown) {
      console.error('[Klipso] Analysis failed:', err)
      setRenderError(err instanceof Error ? err.message : 'Ошибка при анализе аудио')
    } finally {
      setIsAnalyzing(false)
      setAnalyzeStage('')
    }
  }

  // Highlights updates
  const handleToggleHighlight = (id: string) => {
    setHighlights((prev) =>
      prev.map((h) => (h.id === id ? { ...h, selected: !h.selected } : h))
    )
  }

  const handleUpdateHighlight = (id: string, updates: Partial<AIHighlight>) => {
    setHighlights((prev) =>
      prev.map((h) => (h.id === id ? { ...h, ...updates } : h))
    )
  }

  // Handle Render execution
  const handleStartRender = async () => {
    if (!file) return

    // Check daily limit on free plan
    if (plan === 'free' && dailyRenders >= FREE_DAILY_LIMIT) {
      setIsPricingOpen(true)
      return
    }

    if (settings.clipMode === 'ai-highlights') {
      const selected = highlights.filter((h) => h.selected)
      if (selected.length === 0) {
        alert('Пожалуйста, выберите хотя бы один AI-хайлайт для нарезки.')
        return
      }
    }

    setRenderError(null)
    setResults([])
    setProgress({
      active: true,
      ratio: 0,
      stage: 'Инициализация FFmpeg.wasm...',
      current: 0,
      total: 1,
    })

    try {
      const rendered = await renderClips(
        file,
        {
          ...settings,
          plan,
          videoDuration,
          highlights,
        },
        (p: ProgressInfo) => {
          setProgress({
            active: true,
            ratio: p.ratio,
            stage: p.stage,
            current: p.current,
            total: p.total,
          })
        }
      )

      const clipResults: ClipResult[] = rendered.map((r, i) => ({
        id: `clip_${Date.now()}_${i}`,
        blob: r.blob,
        filename: r.filename,
        url: r.url,
        title: r.title,
        viralityScore: r.viralityScore,
      }))

      setResults(clipResults)
      setProgress((prev) => ({ ...prev, active: false, ratio: 1, stage: 'Рендеринг успешно завершён!' }))

      // Log render
      incrementDemoRenders()
      await logRender({
        userId: user?.id,
        template: settings.template,
        segmentsCount: clipResults.length,
        plan,
      })
      await refreshUserAndCount()
    } catch (err: unknown) {
      console.error('[Klipso] Render failed:', err)
      const msg = err instanceof Error ? err.message : 'Неизвестная ошибка рендеринга'
      setRenderError(msg)
      setProgress((prev) => ({ ...prev, active: false }))
    }
  }

  const handleCancel = () => {
    cancelRender()
    setProgress({ active: false, ratio: 0, stage: 'Рендер отменён', current: 0, total: 0 })
  }

  const handleDownloadAll = () => {
    if (results.length > 0) {
      downloadAllAsZip(results)
    }
  }

  const selectedCount = highlights.filter((h) => h.selected).length
  const clipsToRenderCount = settings.clipMode === 'ai-highlights'
    ? selectedCount
    : (settings.batchSplit && videoDuration ? Math.ceil(videoDuration / settings.segmentDuration) : 1)

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F3F4F6] relative overflow-x-hidden flex flex-col font-sans selection:bg-[#06B6D4]/30 selection:text-white">
      {/* Background ambient lighting */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-[#8B5CF6]/10 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="fixed top-1/3 right-10 w-[30rem] h-[30rem] bg-[#06B6D4]/10 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="fixed bottom-10 left-1/3 w-80 h-80 bg-[#3B82F6]/10 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Header */}
      <Header
        plan={plan}
        dailyRenders={dailyRenders}
        renderLimit={FREE_DAILY_LIMIT}
        user={user ? { email: user.email } : null}
        onShowPricing={() => setIsPricingOpen(true)}
        onToggleDevPlan={handleToggleDevPlan}
        onLogin={() => setIsAuthOpen(true)}
        onLogout={async () => {
          await signOut()
          setUser(null)
          setPlan(getDemoPlan())
        }}
      />

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#121215] border border-[#27272A] shadow-lg text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#06B6D4] animate-ping" />
            <span className="text-[#A1A1AA]">
              Вся обработка происходит прямо в вашем браузере через <strong className="text-white">FFmpeg.wasm</strong>
            </span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white uppercase">
            Создавай вирусные <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#8B5CF6] via-[#06B6D4] to-[#22D3EE] glow-cyan">Shorts & Reels</span> за секунды
          </h1>
          <p className="text-sm sm:text-base text-[#A1A1AA]">
            AI находит лучшие моменты, добавляет караоке-субтитры, адаптирует геймплей под 9:16 и обходит детекторы дубликатов соцсетей.
          </p>
        </div>

        {/* 2-Column Grid Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (Upload & AI Highlights) */}
          <div className="lg:col-span-7 space-y-6">
            <VideoDropzone
              onFileSelect={handleFileSelect}
              file={file}
              videoUrl={videoUrl}
              onClear={handleClearVideo}
            />

            {file && (
              <AIHighlightsPanel
                highlights={highlights}
                onToggleHighlight={handleToggleHighlight}
                onUpdateHighlight={handleUpdateHighlight}
                onAnalyze={handleAnalyzeVideo}
                isAnalyzing={isAnalyzing}
                analyzeStage={analyzeStage}
                hasVideo={Boolean(file)}
                speechDetected={speechDetected}
              />
            )}
          </div>

          {/* Right Column (Render Settings & Controls) */}
          <div className="lg:col-span-5 space-y-6">
            <RenderSettings
              settings={settings}
              onChange={setSettings}
              plan={plan}
            />

            {/* Render Launch Box */}
            <div className="rounded-2xl cyber-card p-6 border border-[#27272A] shadow-2xl space-y-4 relative overflow-hidden">
              <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                <span>Выбрано к рендеру:</span>
                <span className="font-bold text-white flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-[#06B6D4]" />
                  {clipsToRenderCount} {clipsToRenderCount === 1 ? 'клип' : 'клипа(-ов)'}
                </span>
              </div>

              {plan === 'free' && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#1C1C22]/80 border border-[#27272A] text-xs">
                  <span className="text-[#A1A1AA]">Лимит на Free:</span>
                  <span className={`font-bold ${dailyRenders >= FREE_DAILY_LIMIT ? 'text-rose-400' : 'text-[#06B6D4]'}`}>
                    {dailyRenders} / {FREE_DAILY_LIMIT} рендеров сегодня
                  </span>
                </div>
              )}

              <button
                disabled={!file || progress.active || isAnalyzing || (plan === 'free' && dailyRenders >= FREE_DAILY_LIMIT)}
                onClick={handleStartRender}
                className="w-full py-4 rounded-xl btn-neon-glow text-white font-extrabold uppercase tracking-wider text-sm flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-all duration-300 group"
              >
                {progress.active ? (
                  <>
                    <Zap className="w-5 h-5 animate-spin text-white" />
                    Рендеринг в процессе...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform text-[#06B6D4]" />
                    Рендерить {clipsToRenderCount} {clipsToRenderCount === 1 ? 'клип' : 'клипа'} 9:16
                  </>
                )}
              </button>

              {plan === 'free' && dailyRenders >= FREE_DAILY_LIMIT && (
                <p className="text-center text-xs text-rose-400 font-medium">
                  Вы исчерпали дневной лимит Free-тарифа.{' '}
                  <button
                    onClick={() => setIsPricingOpen(true)}
                    className="underline text-white hover:text-[#06B6D4] cursor-pointer"
                  >
                    Перейти на PRO
                  </button>
                </p>
              )}
            </div>

            {/* Progress Panel */}
            {(progress.active || renderError || progress.ratio >= 1) && (
              <ProgressPanel
                progress={progress}
                onCancel={handleCancel}
                error={renderError}
              />
            )}
          </div>
        </div>

        {/* Results Gallery Section */}
        {results.length > 0 && (
          <div className="pt-4">
            <ResultsGallery
              results={results}
              onDownloadAll={handleDownloadAll}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#27272A] bg-[#09090B]/90 mt-16 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#71717A]">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="Klipso" className="w-5 h-5 rounded-full" />
            <span>© {new Date().getFullYear()} Klipso Micro-SaaS. Client-side Video AI Clipper.</span>
          </div>
          <div className="flex items-center gap-4">
            <span>FFmpeg WebAssembly Core</span>
            <span>•</span>
            <span>Groq Whisper</span>
            <span>•</span>
            <span>Google Gemini 2.5 Flash</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <PricingModal
        isOpen={isPricingOpen}
        onClose={() => setIsPricingOpen(false)}
        currentPlan={plan}
        onActivatePlan={handleActivatePlan}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={() => {
          refreshUserAndCount()
        }}
      />
    </div>
  )
}
