export type AvatarStyle = 'illustrated' | 'photo' | 'sprite'
export type ChatMode = 'claudeai' | 'api'
export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max'

export const MODELS = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', note: 'most capable' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', note: 'fast & capable' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', note: 'fastest, cheapest' }
] as const

/** Settings as the renderer sees them. The API key itself never leaves the main process. */
export interface PublicSettings {
  model: string
  effort: Effort
  systemPrompt: string
  avatarStyle: AvatarStyle
  spriteIdle: string // absolute path to a PNG/GIF/WebP, used when avatarStyle === 'sprite'
  spriteHover: string
  hoverAnimation: boolean
  showTooltip: boolean
  openChatOnHover: boolean
  alwaysOnTop: boolean
  launchAtLogin: boolean
  city: string // for the Ramadan iftar time
  sounds: boolean
  shortcuts: boolean // global keyboard shortcuts
  chatMode: ChatMode // 'claudeai' = claude.ai in a window (no API key), 'api' = built-in chat
  chatter: boolean // spontaneous speech bubbles
  breakReminders: boolean
  followCursor: boolean
  // key status
  hasStoredKey: boolean
  keySource: 'settings' | 'env' | 'none'
  keyHint: string // e.g. "sk-ant-…a1b2"
}

export type SettingsPatch = Partial<
  Omit<PublicSettings, 'hasStoredKey' | 'keySource' | 'keyHint'>
> & { apiKey?: string | null } // string = set, null = remove

export interface ChatLine {
  role: 'user' | 'assistant'
  text: string
  model?: string
  note?: string
}

export type StreamEvent =
  | { id: string; type: 'text'; text: string }
  | { id: string; type: 'done'; stopReason: string | null; model: string; note?: string }
  | { id: string; type: 'error'; message: string }

export interface SpriteImages {
  idle: string | null // data URLs
  hover: string | null
}

/** Atay's notebook: tea level, streaks and counters, saved in %APPDATA%\atay-avatar\stats.json. */
export interface Stats {
  teaLevel: number // 0..100, how full the berrad is
  lastDay: string // YYYY-MM-DD of the last active day
  streak: number
  bestStreak: number
  totalDays: number
  glasses: number
  pomodoros: number
  tickles: number
  throws: number
  dances: number
  refills: number
  badges: Record<string, string> // badge id -> day it was earned
}
export type StatEvent = 'active' | 'drain' | 'sip' | 'auto-sip' | 'refill' | 'tickle' | 'throw' | 'dance' | 'pomodoro'
export interface TrackResult {
  stats: Stats
  newBadges: string[]
  newDay: boolean
}

export type PomodoroPhase = 'idle' | 'work' | 'break' | 'long-break'
export interface PomodoroState {
  phase: PomodoroPhase
  glass: number // 1..3, which of the three glasses
  endsAt: number
  duration: number
}
export type PomodoroEvent = 'start' | 'glass' | 'break' | 'long-break' | 'done' | 'stop'

/**
 * The avatar window has one fixed size (logical px). The figure (SVG viewBox 240x330 drawn at 55 %)
 * sits at the bottom centre, under a band for speech bubbles. 180x224 is a whole number of
 * physical pixels at 100, 125 and 150 % scaling.
 */
export const AVATAR_WINDOW = { width: 180, height: 224 }
export const AVATAR_FIGURE = { width: 132, height: 182 }

export const SHORTCUTS = [
  { accel: 'Ctrl+Alt+A', label: 'Ouvrir / fermer Claude' },
  { accel: 'Ctrl+Alt+S', label: "Capturer une zone de l'écran pour Claude" },
  { accel: 'Ctrl+Alt+P', label: 'Lancer / arrêter le pomodoro des 3 verres' },
  { accel: 'Ctrl+Alt+H', label: "Cacher / montrer l'avatar" }
] as const

export interface Badge {
  id: string
  icon: string
  label: string
  desc: string
}
export const BADGES: Badge[] = [
  { id: 'first-sip', icon: '🍵', label: 'Première gorgée', desc: 'Boire un verre avec Atay' },
  { id: 'streak-3', icon: '🔥', label: '3 jours de suite', desc: "3 jours d'affilée ensemble" },
  { id: 'streak-7', icon: '📅', label: 'Une semaine', desc: "7 jours d'affilée ensemble" },
  { id: 'streak-30', icon: '🏆', label: 'Un mois sans rater', desc: "30 jours d'affilée" },
  { id: 'days-30', icon: '🎩', label: 'Le tarbouche', desc: '30 jours ensemble : Atay porte le tarbouche' },
  { id: 'days-100', icon: '✨', label: 'Berrad en or', desc: '100 jours ensemble : le berrad devient doré' },
  { id: 'tea-master', icon: '🫖', label: 'Maître du thé', desc: '100 verres bus' },
  { id: 'refill-10', icon: '🌿', label: 'Roi de la menthe', desc: 'Refaire le thé 10 fois' },
  { id: 'pomodoro-1', icon: '⏱️', label: 'Premier pomodoro', desc: 'Finir les 3 verres' },
  { id: 'pomodoro-10', icon: '👑', label: 'Pomodoro king', desc: '10 pomodoros des 3 verres' },
  { id: 'night-owl', icon: '🦉', label: 'Couche-tard', desc: 'Actif entre 1 h et 4 h du matin' },
  { id: 'early-bird', icon: '🐓', label: 'Lève-tôt', desc: 'Actif entre 4 h 30 et 6 h 30' },
  { id: 'tickle', icon: '😂', label: 'Chatouilleur', desc: 'Chatouiller Atay' },
  { id: 'throw', icon: '🪃', label: 'Lanceur', desc: "Lancer Atay à travers l'écran" },
  { id: 'dance', icon: '💃', label: 'Roi du chaabi', desc: 'Faire danser Atay' }
]
