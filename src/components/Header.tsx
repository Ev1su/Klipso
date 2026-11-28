import { Zap, User, LogOut, ChevronDown, Sparkles, Gift } from 'lucide-react'
import { useState } from 'react'

interface HeaderProps {
  plan: 'free' | 'pro'
  dailyRenders: number
  renderLimit: number
  user: { email: string } | null
  onShowPricing: () => void
  onToggleDevPlan: () => void
  onLogin: () => void
  onLogout: () => void
}

export function Header({
  plan,
  dailyRenders,
  renderLimit,
  user,
  onShowPricing,
  onToggleDevPlan,
  onLogin,
  onLogout,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const remaining = renderLimit - dailyRenders

  return (
    <header className="sticky top-0 z-50 border-b border-[#27272A] bg-[#09090B]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between">
        {/* Brand Logo & Name */}
        <div
          className="flex items-center gap-3 group cursor-pointer"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <div className="relative flex items-center justify-center">
            <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-[#8B5CF6] via-[#06B6D4] to-[#22D3EE] opacity-70 blur-md group-hover:opacity-100 group-hover:blur-lg transition-all duration-300 animate-pulse-ring" />
            <img
              src="/logo.png"
              alt="Klipso"
              className="relative w-10 h-10 rounded-full object-cover border border-[#06B6D4]/40 shadow-lg"
              onError={(e) => {
                // Fallback icon if logo.png not rendered
                e.currentTarget.style.display = 'none'
              }}
            />
          </div>
          <div className="flex flex-col">
            <span className="text-xl sm:text-2xl font-black tracking-widest text-[#F3F4F6] glow-cyan uppercase">
              KLIPSO
            </span>
            <span className="text-[10px] uppercase tracking-wider font-semibold bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] bg-clip-text text-transparent -mt-1">
              AI Video Clipper
            </span>
          </div>
        </div>

        {/* Center: Render counter + Fast Dev Pro Toggle */}
        <div className="hidden sm:flex items-center gap-3">
          {plan === 'pro' ? (
            <button
              onClick={onToggleDevPlan}
              title="Нажмите, чтобы переключить на Free для теста"
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#8B5CF6]/20 to-[#06B6D4]/20 border border-[#06B6D4]/40 box-glow-cyan hover:scale-105 transition-all cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-[#06B6D4] animate-pulse" />
              <span className="text-xs font-bold text-[#06B6D4] tracking-wide">PRO ∞ БЕЗЛИМИТ</span>
              <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-[#06B6D4]/20 text-[#A5F3FC]">Dev</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <div
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold backdrop-blur-md transition-all ${
                  remaining <= 0
                    ? 'bg-rose-500/10 border-rose-500/40 text-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.2)]'
                    : remaining === 1
                    ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                    : 'bg-[#121215] border-[#27272A] text-[#A1A1AA]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${remaining <= 0 ? 'bg-rose-500' : 'bg-[#06B6D4] animate-pulse'}`} />
                <span>{Math.max(0, remaining)}/{renderLimit} рендеров сегодня</span>
              </div>

              {/* Dev Pro Button */}
              <button
                onClick={onToggleDevPlan}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#8B5CF6]/20 to-[#06B6D4]/20 border border-[#06B6D4]/40 text-xs font-bold text-[#06B6D4] hover:box-glow-cyan transition-all cursor-pointer"
              >
                <Gift className="w-3.5 h-3.5 text-[#8B5CF6]" />
                Вкл PRO (Dev)
              </button>
            </div>
          )}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={onShowPricing}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#A1A1AA] hover:text-[#06B6D4] hover:glow-cyan transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#8B5CF6]" />
            Тарифы
          </button>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#121215] border border-[#27272A] hover:border-[#06B6D4]/50 text-xs font-medium text-white transition-all shadow-md"
              >
                <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#8B5CF6] to-[#06B6D4] flex items-center justify-center text-[10px] font-bold">
                  {user.email[0]?.toUpperCase()}
                </div>
                <span className="max-w-[110px] truncate">{user.email}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#71717A]" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full mt-2 w-52 bg-[#121215] border border-[#27272A] rounded-xl shadow-2xl py-1.5 z-50 backdrop-blur-xl">
                  <div className="px-4 py-2 border-b border-[#27272A]/60 mb-1">
                    <p className="text-[11px] text-[#71717A]">Аккаунт</p>
                    <p className="text-xs font-semibold text-white truncate">{user.email}</p>
                  </div>
                  <button
                    onClick={() => { setMenuOpen(false); onToggleDevPlan() }}
                    className="w-full text-left px-4 py-2.5 text-xs text-[#CBD5E1] hover:text-[#06B6D4] hover:bg-[#1C1C22] transition-colors flex items-center gap-2 font-medium"
                  >
                    <Gift className="w-4 h-4 text-[#06B6D4]" /> Переключить тариф (Dev)
                  </button>
                  <button
                    onClick={() => { setMenuOpen(false); onShowPricing() }}
                    className="w-full text-left px-4 py-2.5 text-xs text-[#CBD5E1] hover:text-[#06B6D4] hover:bg-[#1C1C22] transition-colors flex items-center gap-2 font-medium"
                  >
                    <Zap className="w-4 h-4 text-[#8B5CF6]" /> Все тарифы
                  </button>
                  <button
                    onClick={() => { setMenuOpen(false); onLogout() }}
                    className="w-full text-left px-4 py-2.5 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors flex items-center gap-2 font-medium"
                  >
                    <LogOut className="w-4 h-4" /> Выйти
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onLogin}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] via-[#7C3AED] to-[#06B6D4] text-white text-xs font-extrabold uppercase tracking-wider hover:opacity-95 shadow-[0_0_20px_-3px_rgba(6,182,212,0.4)] transition-all cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              Войти
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
