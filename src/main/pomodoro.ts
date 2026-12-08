import type { PomodoroEvent, PomodoroPhase, PomodoroState } from '../shared/types'

/**
 * "Pomodoro des 3 verres": three 25-minute glasses with 5-minute breaks, then a long break.
 * (Le 1er verre est amer comme la vie, le 2e fort comme l'amour, le 3e doux comme la mort.)
 * ATAY_POMODORO_SCALE=0.01 shortens every phase, for testing.
 */
const SCALE = Number(process.env.ATAY_POMODORO_SCALE) || 1
const MIN = 60_000 * SCALE
const WORK = 25 * MIN
const BREAK = 5 * MIN
const LONG_BREAK = 15 * MIN

let state: PomodoroState = { phase: 'idle', glass: 0, endsAt: 0, duration: 0 }
let timer: NodeJS.Timeout | null = null
let listener: (s: PomodoroState, ev: PomodoroEvent) => void = () => {}

export const onPomodoro = (l: typeof listener) => (listener = l)
export const pomodoroState = () => state
export const pomodoroRunning = () => state.phase !== 'idle'

function enter(phase: PomodoroPhase, glass: number, duration: number, ev: PomodoroEvent): void {
  if (timer) clearTimeout(timer)
  timer = null
  state = { phase, glass, endsAt: Date.now() + duration, duration }
  if (phase !== 'idle') timer = setTimeout(next, duration)
  listener(state, ev)
}

function next(): void {
  const { phase, glass } = state
  if (phase === 'work') {
    if (glass < 3) enter('break', glass, BREAK, 'break')
    else enter('long-break', 3, LONG_BREAK, 'long-break')
  } else if (phase === 'break') enter('work', glass + 1, WORK, 'glass')
  else if (phase === 'long-break') enter('idle', 0, 0, 'done')
}

export const startPomodoro = () => enter('work', 1, WORK, 'start')
export const stopPomodoro = () => enter('idle', 0, 0, 'stop')
export const skipPomodoroPhase = () => pomodoroRunning() && next()
export const togglePomodoro = () => (pomodoroRunning() ? stopPomodoro() : startPomodoro())
