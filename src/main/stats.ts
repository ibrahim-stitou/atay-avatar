import { app } from 'electron'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { StatEvent, Stats, TrackResult } from '../shared/types'

/** Atay's notebook: tea level, daily streak, counters and badges. Local JSON, nothing leaves the PC. */

const file = () => join(app.getPath('userData'), 'stats.json')
const fresh = (): Stats => ({
  teaLevel: 100,
  lastDay: '',
  streak: 0,
  bestStreak: 0,
  totalDays: 0,
  glasses: 0,
  pomodoros: 0,
  tickles: 0,
  throws: 0,
  dances: 0,
  refills: 0,
  badges: {}
})

let cache: Stats | null = null

export function getStats(): Stats {
  if (cache) return cache
  try {
    cache = { ...fresh(), ...JSON.parse(readFileSync(file(), 'utf8')) }
  } catch {
    cache = fresh()
  }
  return cache!
}

function save(): void {
  mkdirSync(app.getPath('userData'), { recursive: true })
  writeFileSync(file(), JSON.stringify(cache, null, 2), 'utf8')
}

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const drink = (s: Stats, amount: number) => (s.teaLevel = Math.max(0, s.teaLevel - amount))

export function track(ev: StatEvent): TrackResult {
  const s = getStats()
  const now = new Date()
  const today = dayKey(now)
  let newDay = false
  if (s.lastDay !== today) {
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    s.streak = s.lastDay === dayKey(yesterday) ? s.streak + 1 : 1
    s.bestStreak = Math.max(s.bestStreak, s.streak)
    s.totalDays += 1
    s.lastDay = today
    newDay = true
  }

  switch (ev) {
    case 'sip':
      s.glasses += 1
      drink(s, 8)
      break
    case 'auto-sip':
      drink(s, 3)
      break
    case 'drain': // 5 minutes of activity
      drink(s, 1)
      break
    case 'refill':
      s.teaLevel = 100
      s.refills += 1
      break
    case 'tickle':
      s.tickles += 1
      break
    case 'throw':
      s.throws += 1
      break
    case 'dance':
      s.dances += 1
      break
    case 'pomodoro':
      s.pomodoros += 1
      break
  }

  const h = now.getHours() + now.getMinutes() / 60
  const present = ev === 'active' || ev === 'drain'
  const earned: Record<string, boolean> = {
    'first-sip': s.glasses >= 1,
    'streak-3': s.streak >= 3,
    'streak-7': s.streak >= 7,
    'streak-30': s.streak >= 30,
    'days-30': s.totalDays >= 30,
    'days-100': s.totalDays >= 100,
    'tea-master': s.glasses >= 100,
    'refill-10': s.refills >= 10,
    'pomodoro-1': s.pomodoros >= 1,
    'pomodoro-10': s.pomodoros >= 10,
    'night-owl': present && h >= 1 && h < 4,
    'early-bird': present && h >= 4.5 && h < 6.5,
    tickle: s.tickles >= 1,
    throw: s.throws >= 1,
    dance: s.dances >= 1
  }
  const newBadges = Object.keys(earned).filter((id) => earned[id] && !s.badges[id])
  for (const id of newBadges) s.badges[id] = today
  save()
  return { stats: s, newBadges, newDay }
}
