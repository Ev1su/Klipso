import { useState } from 'react'
import { X, Mail, Lock, Loader2, Eye, EyeOff } from 'lucide-react'
import { signInWithEmail, signUpWithEmail, isSupabaseConfigured } from '../lib/supabase'

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)

    if (!isSupabaseConfigured) {
      setError('Supabase ключи не подключены в .env файле. Вы работаете в демо-режиме (данные сохраняются в браузере).')
      setLoading(false)
      return
    }

    try {
      if (mode === 'signin') {
        const { error } = await signInWithEmail(email, password)
        if (error) throw error
        onSuccess()
        onClose()
      } else {
        const { error } = await signUpWithEmail(email, password)
        if (error) throw error
        setSuccess('Письмо со ссылкой для входа отправлено на вашу почту!')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Произошла непредвиденная ошибка')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/85 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-[#121215] border border-[#27272A] rounded-3xl shadow-2xl p-6 overflow-hidden">
        <div className="absolute -top-16 -right-16 w-36 h-36 bg-[#06B6D4]/15 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center justify-between mb-6 relative z-10">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="Klipso" className="w-7 h-7 rounded-full object-cover border border-[#06B6D4]/40" />
            <h2 className="text-base font-extrabold text-white">
              {mode === 'signin' ? 'Вход в аккаунт' : 'Регистрация в Klipso'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-[#1C1C22] hover:bg-[#27272A] text-[#A1A1AA] hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 p-3 rounded-xl bg-[#06B6D4]/5 border border-[#06B6D4]/20 text-[11px] text-[#A5F3FC] leading-relaxed">
            ℹ️ Supabase API ключи не заданы в <code className="text-[#06B6D4]">.env</code>. Сервис полностью функционирует в локальном демо-режиме (localStorage).
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 relative z-10">
          <div>
            <label className="block text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider mb-1.5">Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#71717A]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="creator@klipso.app"
                required
                className="w-full pl-10 pr-3.5 py-2.5 bg-[#09090B] border border-[#27272A] rounded-xl text-xs text-white placeholder-[#52525B] focus:outline-none focus:border-[#06B6D4] focus:box-glow-cyan transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider mb-1.5">Пароль</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#71717A]" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="w-full pl-10 pr-10 py-2.5 bg-[#09090B] border border-[#27272A] rounded-xl text-xs text-white placeholder-[#52525B] focus:outline-none focus:border-[#06B6D4] focus:box-glow-cyan transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#CBD5E1] transition-colors cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">{error}</p>}
          {success && <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2">{success}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl btn-neon-glow text-white text-xs font-black uppercase tracking-wider disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'signin' ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-[#71717A]">
          {mode === 'signin' ? 'Ещё нет аккаунта?' : 'Уже зарегистрированы?'}{' '}
          <button
            onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(null); setSuccess(null) }}
            className="text-[#06B6D4] hover:underline font-bold ml-1 cursor-pointer"
          >
            {mode === 'signin' ? 'Создать аккаунт' : 'Войти'}
          </button>
        </p>
      </div>
    </div>
  )
}
