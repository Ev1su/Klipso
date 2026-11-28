import { X, Check, Zap, Shield, Infinity as InfinityIcon, Gift } from 'lucide-react'

interface PricingModalProps {
  isOpen: boolean
  onClose: () => void
  currentPlan: 'free' | 'pro'
  onActivatePlan: (plan: 'free' | 'pro') => void
}

export function PricingModal({ isOpen, onClose, currentPlan, onActivatePlan }: PricingModalProps) {
  if (!isOpen) return null

  const handleDevActivate = (plan: 'free' | 'pro') => {
    onActivatePlan(plan)
    onClose()
  }

  const handleCheckout = () => {
    alert('Переход на защищённую страницу оплаты LemonSqueezy Checkout... (Тестовый режим)')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/85 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-[#121215] border border-[#27272A] rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden">
        <div className="absolute -top-24 -left-24 w-60 h-60 bg-[#8B5CF6]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-60 h-60 bg-[#06B6D4]/15 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="p-6 sm:p-7 border-b border-[#27272A]/70 flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full border border-[#06B6D4]/30 p-1 flex items-center justify-center bg-[#1C1C22]">
              <img src="/logo.png" alt="Klipso" className="w-full h-full object-cover rounded-full" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
                Тарифные планы <span className="text-[#06B6D4] glow-cyan">KLIPSO</span>
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">Рендеринг видео в браузере без очередей и лимитов</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-[#1C1C22] text-[#A1A1AA] hover:text-white hover:bg-[#27272A] transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Plans Grid */}
        <div className="p-6 sm:p-7 grid grid-cols-1 sm:grid-cols-2 gap-5 relative z-10">
          {/* Free Plan */}
          <div className={`rounded-2xl border p-5 flex flex-col justify-between ${
            currentPlan === 'free' ? 'border-[#27272A] bg-[#09090B]' : 'border-[#27272A]/60 bg-[#0C0C0E]'
          }`}>
            <div>
              <div className="mb-4">
                <span className="text-xs font-bold text-[#71717A] uppercase tracking-wider">Базовый старт</span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-3xl font-black text-white">$0</span>
                  <span className="text-xs text-[#71717A]">/навсегда</span>
                </div>
              </div>
              <ul className="space-y-3 mb-6">
                {[
                  '720×1280 (HD), 30fps (4 Mbps)',
                  '3 рендера в день',
                  'Водяной знак Klipso',
                  'Все 9:16 шаблоны',
                  'Уникализация под алгоритмы',
                  'AI субтитры включены',
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-xs text-[#A1A1AA]">
                    <Check className="w-4 h-4 text-[#71717A] shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            {currentPlan === 'free' ? (
              <div className="w-full py-2.5 rounded-xl bg-[#1C1C22] text-center text-xs font-bold text-[#71717A]">
                Ваш текущий тариф
              </div>
            ) : (
              <button
                onClick={() => handleDevActivate('free')}
                className="w-full py-2.5 rounded-xl border border-[#27272A] text-xs font-bold text-[#A1A1AA] hover:text-white hover:border-[#71717A] transition-colors cursor-pointer"
              >
                Переключить на Free (для теста)
              </button>
            )}
          </div>

          {/* Pro Plan */}
          <div className="relative rounded-2xl border-2 border-[#06B6D4] bg-gradient-to-b from-[#161824] to-[#0E1017] p-5 flex flex-col justify-between box-glow-multi">
            <div className="absolute -top-3.5 right-4 px-3 py-1 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] text-[10px] font-black uppercase tracking-wider text-white shadow-lg">
              ★ Максимум возможностей
            </div>

            <div>
              <div className="mb-4">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold text-[#06B6D4] uppercase tracking-wider">Klipso PRO</span>
                  <Zap className="w-3.5 h-3.5 text-[#06B6D4]" />
                </div>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-3xl font-black text-white glow-cyan">$4</span>
                  <span className="text-xs text-[#A1A1AA]">/месяц</span>
                </div>
              </div>
              <ul className="space-y-3 mb-5">
                {[
                  '1080×1920 (Full HD), 60fps (8 Mbps)',
                  'БЕЗЛИМИТНЫЕ рендеры (без суточных лимитов)',
                  'БЕЗ водяного знака',
                  'Приоритет многопоточного FFmpeg.wasm',
                  'Сохранение пресетов и настроек',
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-xs text-white font-medium">
                    <Check className="w-4 h-4 text-[#06B6D4] shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 mt-2">
              <button
                onClick={() => handleDevActivate('pro')}
                className={`w-full py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  currentPlan === 'pro'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'btn-neon-glow text-white shadow-lg'
                }`}
              >
                <Gift className="w-4 h-4" />
                {currentPlan === 'pro' ? 'Тариф PRO уже активен ✓' : 'Активировать PRO бесплатно'}
              </button>

              {currentPlan !== 'pro' && (
                <button
                  onClick={handleCheckout}
                  className="w-full py-2 rounded-xl text-[11px] font-semibold text-[#A1A1AA] hover:text-white transition-colors text-center"
                >
                  Или перейти к оплате $4 (LemonSqueezy)
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="px-7 pb-6 flex flex-wrap items-center justify-center gap-6 text-[11px] text-[#71717A] border-t border-[#27272A]/40 pt-4 relative z-10">
          <div className="flex items-center gap-1.5"><Gift className="w-3.5 h-3.5 text-[#06B6D4]" /> Для разработки PRO доступен бесплатно в 1 клик</div>
          <div className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-[#06B6D4]" /> LemonSqueezy Checkout интеграция</div>
          <div className="flex items-center gap-1.5"><InfinityIcon className="w-3.5 h-3.5 text-[#8B5CF6]" /> Без скрытых списаний</div>
        </div>
      </div>
    </div>
  )
}
