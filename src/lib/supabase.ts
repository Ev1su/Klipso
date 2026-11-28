import { createClient, SupabaseClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

export let supabase: SupabaseClient | null = null
if (isSupabaseConfigured) {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
}

// ---- Demo / localStorage fallback ----
const DEMO_RENDER_KEY = 'klipso_demo_renders'
const DEMO_PLAN_KEY = 'klipso_demo_plan'

export function getDemoRenders(): number {
  try {
    const stored = localStorage.getItem(DEMO_RENDER_KEY)
    if (!stored) return 0
    const { count, date } = JSON.parse(stored)
    if (date !== new Date().toDateString()) return 0
    return count
  } catch {
    return 0
  }
}

export function incrementDemoRenders(): void {
  const count = getDemoRenders() + 1
  localStorage.setItem(DEMO_RENDER_KEY, JSON.stringify({ count, date: new Date().toDateString() }))
}

export function getDemoPlan(): 'free' | 'pro' {
  return (localStorage.getItem(DEMO_PLAN_KEY) as 'free' | 'pro') || 'free'
}

export function setDemoPlan(plan: 'free' | 'pro'): void {
  localStorage.setItem(DEMO_PLAN_KEY, plan)
}

// ---- Public API ----
export interface UserProfile {
  id: string
  email: string
  plan: 'free' | 'pro'
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  if (!supabase) {
    return null
  }
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
  return data ? { id: user.id, email: user.email || '', plan: data.plan } : null
}

export async function getDailyRenderCount(userId?: string): Promise<number> {
  if (!supabase || !userId) return getDemoRenders()
  const { data } = await supabase.rpc('get_daily_renders', { p_user_id: userId })
  return data || 0
}

export async function logRender(params: {
  userId?: string
  template: string
  segmentsCount: number
  plan: string
}): Promise<void> {
  if (!supabase || !params.userId) {
    incrementDemoRenders()
    return
  }
  await supabase.from('render_logs').insert({
    user_id: params.userId,
    template: params.template,
    segments_count: params.segmentsCount,
    plan_at_time: params.plan,
  })
}

export async function signInWithEmail(email: string, password: string) {
  if (!supabase) throw new Error('Supabase not configured. Add .env keys.')
  return supabase.auth.signInWithPassword({ email, password })
}

export async function signUpWithEmail(email: string, password: string) {
  if (!supabase) throw new Error('Supabase not configured. Add .env keys.')
  return supabase.auth.signUp({ email, password })
}

export async function signOut() {
  if (!supabase) return
  await supabase.auth.signOut()
}

export async function getPresets(userId: string) {
  if (!supabase) return []
  const { data } = await supabase.from('presets').select('*').eq('user_id', userId).order('created_at', { ascending: false })
  return data || []
}

export async function savePreset(userId: string, name: string, settings: Record<string, unknown>) {
  if (!supabase) return
  await supabase.from('presets').insert({ user_id: userId, name, settings })
}

export const FREE_RENDER_LIMIT = 3
