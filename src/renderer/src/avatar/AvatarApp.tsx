import { useEffect, useRef, useState } from 'react'
import { AVATAR_FIGURE, AVATAR_WINDOW, BADGES, type PomodoroState, type PublicSettings, type SpriteImages, type StatEvent, type Stats, type TrackResult } from '../../../shared/types'
import AvatarFigure, { ACTIVE_MOODS, type Mood } from './AvatarFigure'
import { dayEvent, hhmm, iftarTime, untilText, type DayEvent } from './calendar'
import * as P from './personality'
import { clink, playChaabi } from './sound'

const DRAG_THRESHOLD = 4
// the figure has a fixed pixel size at the bottom of the window; the band above it is for speech bubbles
const FIGURE_TOP = AVATAR_WINDOW.height - AVATAR_FIGURE.height
const HEAD_Y = FIGURE_TOP + (92 / 330) * AVATAR_FIGURE.height // eye level, in window px
const SLEEP_AFTER_MS = 4 * 60_000
const BREAK_AFTER_MIN = 50
const IDLE_RESET_MS = 5 * 60_000
const DRAIN_EVERY_MS = 5 * 60_000
const THROW_MIN_SPEED = 900 // px/s
const DOUBLE_CLICK_MS = 320
const clamp = (v: number, a = -1, b = 1) => Math.max(a, Math.min(b, v))
const dayKey = () => new Date().toDateString()

type Bubble = { text: string; sub?: string; key: number }

export default function AvatarApp() {
  const [settings, setSettings] = useState<PublicSettings | null>(null)
  const [sprites, setSprites] = useState<SpriteImages>({ idle: null, hover: null })
  const [hover, setHover] = useState(false)
  const [pouring, setPouring] = useState(false)
  const [busy, setBusy] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [stream, setStream] = useState<string | null>(null)
  const [look, setLook] = useState({ x: 0, y: 0 })
  const [mood, setMood] = useState<Mood>('idle')
  const [night, setNight] = useState(P.isNight())
  const [bubble, setBubble] = useState<Bubble | null>(null)
  const [hoverLine, setHoverLine] = useState(P.HOVER[0])
  const [thinkingLine, setThinkingLine] = useState(P.THINKING[0])
  const [stats, setStats] = useState<Stats | null>(null)
  const [pomo, setPomo] = useState<PomodoroState>({ phase: 'idle', glass: 0, endsAt: 0, duration: 0 })
  const [now, setNow] = useState(Date.now())
  const [event, setEvent] = useState<DayEvent | null>(() => dayEvent())

  const svgRef = useRef<SVGSVGElement>(null)
  const ignoring = useRef(true)
  const drag = useRef<{ sx: number; sy: number; moved: boolean; id: number; target: Element; samples: { x: number; y: number; t: number }[] } | null>(null)
  const lastMove = useRef(Date.now())
  const activeSince = useRef(Date.now())
  const activeMs = useRef(0)
  const moodTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const bubbleTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const clickTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const lastClick = useRef(0)
  const queue = useRef<{ text: string; ms: number }[]>([])
  const showing = useRef(false)
  const tickle = useRef<{ t: number; d: number }[]>([])
  const lastPos = useRef<{ x: number; y: number; t: number } | null>(null)
  const tickleCooldown = useRef(0)
  const announced = useRef<Record<string, boolean>>({})
  const lastEventKind = useRef(event?.kind ?? null)

  const city = settings?.city ?? 'Casablanca'
  const empty = stats ? stats.teaLevel < 5 : false
  const iftar = event?.kind === 'ramadan' ? iftarTime(new Date(now), city) : null
  const fasting = Boolean(iftar && new Date(now).getHours() >= 4 && now < iftar.getTime())

  // ---------- speech bubbles: say() interrupts, announce() waits its turn ----------
  const show = (text: string, ms: number) => {
    clearTimeout(bubbleTimer.current)
    showing.current = true
    setBubble({ text, key: Date.now() })
    bubbleTimer.current = setTimeout(() => {
      showing.current = false
      setBubble(null)
      const next = queue.current.shift()
      if (next) setTimeout(() => show(next.text, next.ms), 350)
    }, ms)
  }
  const say = (text: string, ms = 4800) => show(text, ms)
  const announce = (text: string, ms = 5200) => {
    if (showing.current) queue.current.push({ text, ms })
    else show(text, ms)
  }
  const moodFor = (m: Mood, ms: number) => {
    clearTimeout(moodTimer.current)
    setMood(m)
    moodTimer.current = setTimeout(() => setMood('idle'), ms)
  }
  const sounds = () => state.current.settings?.sounds !== false

  // ---------- notebook ----------
  const applyTrack = (r: TrackResult) => {
    setStats({ ...r.stats })
    if (r.newDay && r.stats.streak > 1) announce(P.streakLine(r.stats.streak))
    for (const id of r.newBadges) {
      const b = BADGES.find((x) => x.id === id)
      if (b) announce(`🏅 Badge débloqué : ${b.icon} ${b.label} !`, 5000)
      if (P.BADGE_EXTRA[id]) announce(P.BADGE_EXTRA[id], 4500)
    }
  }
  const track = (ev: StatEvent) => window.api.track(ev).then((r) => act.current.applyTrack(r))

  // ---------- actions ----------
  const sip = () => {
    const s = state.current
    if (s.fasting) return say(P.pick(P.FASTING), 2800)
    if (s.empty) {
      moodFor('sulk', 2000)
      return say(P.pick(P.EMPTY), 3800)
    }
    moodFor('sip', 2400)
    say(P.pick(P.SIP), 2600)
    if (sounds()) clink(0.7)
    void track('sip')
  }
  const refill = () => {
    if (state.current.mood === 'brew') return
    setHover(false)
    moodFor('brew', 2600)
    say(P.pick(P.BREWING), 2600)
    setTimeout(() => {
      void track('refill')
      moodFor('cheers', 1800)
      say(P.pick(P.BREWED), 3000)
      if (sounds()) clink()
    }, 2600)
  }
  const dance = () => {
    if (ACTIVE_MOODS.includes(state.current.mood)) return
    setHover(false)
    const ms = sounds() ? playChaabi() : 4500
    moodFor('dance', ms + 200)
    say(P.pick(P.DANCE), 2600)
    void track('dance')
  }
  const giggle = () => {
    moodFor('giggle', 1700)
    say(P.pick(P.GIGGLE), 2200)
    void track('tickle')
  }

  const state = useRef({ mood, busy, chatOpen, hover, settings, stats, pomo, event, fasting, empty })
  state.current = { mood, busy, chatOpen, hover, settings, stats, pomo, event, fasting, empty }
  // event handlers registered once call the latest version of these
  const act = useRef({ say, announce, moodFor, applyTrack, track, sip, refill, dance, giggle })
  act.current = { say, announce, moodFor, applyTrack, track, sip, refill, dance, giggle }

  useEffect(() => {
    const a = () => act.current
    window.api.getSettings().then(setSettings)
    window.api.getStats().then(setStats)
    window.api.getPomodoro().then(setPomo)
    const greet = setTimeout(() => {
      const ev = state.current.event
      a().say(ev ? ev.greeting : P.greeting(), 6000)
      a().moodFor('cheers', 1800)
      void window.api.track('active').then((r) => {
        a().applyTrack(r)
        if (r.stats.teaLevel < 5) a().announce(P.pick(P.EMPTY))
        else if (r.stats.teaLevel < 25) a().announce(P.pick(P.LOW))
      })
    }, 1200)
    const offs = [
      window.api.onSettings(setSettings),
      window.api.onBusy((b) => {
        setBusy(b)
        if (b) setThinkingLine(P.pick(P.THINKING))
      }),
      window.api.onChatVisibility(setChatOpen),
      window.api.onMood((m) => {
        if (m === 'cheers') {
          a().moodFor('cheers', 2000)
          if (!state.current.chatOpen) a().say(P.pick(P.CHEERS), 2600)
        } else if (m === 'oops') {
          a().moodFor('oops', 1200)
          a().say(P.pick(P.OOPS), 3000)
        }
      }),
      window.api.onSay((text) => a().say(text, 5000)),
      window.api.onAction((x) => (x === 'dance' ? a().dance() : a().refill())),
      window.api.onFlight((phase) => {
        if (phase === 'start') {
          clearTimeout(moodTimer.current)
          setMood('dizzy')
          setHover(false)
          a().say(P.pick(P.FLYING), 1400)
        } else {
          a().moodFor('dizzy', 1800)
          a().say(P.pick(P.LAND), 3000)
          void a().track('throw')
        }
      }),
      window.api.onPomodoro((s, ev) => {
        setPomo(s)
        const T = P.POMODORO
        if (ev === 'start') {
          a().say(T.start, 6000)
          a().moodFor('cheers', 1600)
        } else if (ev === 'glass') a().say(s.glass === 2 ? T.glass2 : T.glass3, 6000)
        else if (ev === 'break') {
          a().say(T.break, 6000)
          a().moodFor('sip', 2400)
          if (state.current.settings?.sounds !== false) clink()
        } else if (ev === 'long-break') {
          a().say(T.longBreak, 7000)
          a().moodFor('cheers', 2000)
          if (state.current.settings?.sounds !== false) clink()
          void a().track('pomodoro')
        } else if (ev === 'done') a().say(T.done, 6000)
        else if (ev === 'stop') a().say(T.stop, 4000)
      }),
      window.api.onCursor((fx, fy) => {
        const t = Date.now()
        if (t - lastMove.current > IDLE_RESET_MS) activeSince.current = t // fresh work session
        lastMove.current = t
        if (state.current.mood === 'sleep') {
          setMood('idle')
          a().say(P.pick(P.WAKE), 2600)
        }
        if (state.current.settings?.followCursor === false) return
        const dx = (fx - 0.5) * AVATAR_WINDOW.width
        const dy = fy * AVATAR_WINDOW.height - HEAD_Y
        setLook({ x: clamp(dx / 260), y: clamp(dy / 260) })
      })
    ]
    return () => {
      clearTimeout(greet)
      offs.forEach((off) => off())
    }
  }, [])

  // slow clock: night, calendar, sleep, tea draining, break reminders, iftar
  useEffect(() => {
    const t = setInterval(() => {
      const a = act.current
      const s = state.current
      const t = Date.now()
      setNight(P.isNight())
      const ev = dayEvent()
      setEvent((prev) => (prev?.kind === ev?.kind && prev?.greeting === ev?.greeting ? prev : ev))
      if (ev && ev.kind !== lastEventKind.current) {
        a.announce(ev.greeting, 6000)
        a.moodFor('cheers', 1800)
      }
      lastEventKind.current = ev?.kind ?? null

      const idleFor = t - lastMove.current
      if (idleFor > SLEEP_AFTER_MS && s.mood === 'idle' && !s.busy && !s.chatOpen && !s.hover) {
        clearTimeout(moodTimer.current)
        setMood('sleep')
      }
      if (idleFor < 60_000) {
        activeMs.current += 15_000
        if (activeMs.current >= DRAIN_EVERY_MS) {
          activeMs.current = 0
          void a.track('drain')
        }
      }
      const activeMin = Math.floor((t - activeSince.current) / 60_000)
      if (s.pomo.phase === 'idle' && s.settings?.breakReminders !== false && idleFor < 60_000 && activeMin >= BREAK_AFTER_MIN) {
        activeSince.current = t
        a.say(P.breakNudge(activeMin), 9000)
        a.moodFor('cheers', 1600)
      }
      if (ev?.kind === 'ramadan') {
        const left = (iftarTime(new Date(), s.settings?.city ?? 'Casablanca').getTime() - t) / 60_000
        const day = dayKey()
        if (left <= 30 && left > 29 && !announced.current[`${day}-soon`]) {
          announced.current[`${day}-soon`] = true
          a.announce(P.iftarSoon(30))
        }
        if (left <= 0 && left > -30 && !announced.current[`${day}-iftar`]) {
          announced.current[`${day}-iftar`] = true
          a.say(P.IFTAR, 8000)
          a.moodFor('cheers', 2200)
          if (s.settings?.sounds !== false) clink()
        }
      }
    }, 15_000)
    return () => clearInterval(t)
  }, [])

  // spontaneous chatter every 4-9 minutes (quiet during a pomodoro glass)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const schedule = () => {
      t = setTimeout(() => {
        const a = act.current
        const s = state.current
        const free = s.mood === 'idle' && !s.busy && !s.chatOpen && !s.hover && s.pomo.phase !== 'work'
        if (s.settings?.chatter !== false && free) {
          const level = s.stats?.teaLevel ?? 100
          if (s.empty) a.say(P.pick(P.EMPTY), 6000)
          else if (s.fasting) {
            const ift = iftarTime(new Date(), s.settings?.city ?? 'Casablanca')
            a.say(`🌙 Ftour à ${hhmm(ift)} · dans ${untilText(ift.getTime() - Date.now())}`)
          } else if (level < 25 && Math.random() < 0.4) a.say(P.pick(P.LOW))
          else if (Math.random() < 0.4) {
            a.moodFor('sip', 2400)
            a.say(P.pick(P.SIP), 2600)
            void a.track('auto-sip')
          } else a.say(P.idleLine())
        }
        schedule()
      }, (4 + Math.random() * 5) * 60_000)
    }
    schedule()
    return () => clearTimeout(t)
  }, [])

  // a 1-second clock while the pomodoro runs
  useEffect(() => {
    if (pomo.phase === 'idle') return
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [pomo.phase])

  useEffect(() => {
    if (settings?.avatarStyle === 'sprite') window.api.loadSprites().then(setSprites)
  }, [settings?.avatarStyle, settings?.spriteIdle, settings?.spriteHover])

  const animate = settings?.hoverAnimation ?? true
  const lifted = animate && (hover || busy) && !ACTIVE_MOODS.includes(mood)

  useEffect(() => {
    if (!lifted) {
      setPouring(false)
      return
    }
    if (empty && !busy) act.current.say(P.NOTHING_TO_POUR, 2600)
    const t = setTimeout(() => setPouring(true), 420)
    return () => clearTimeout(t)
  }, [lifted]) // eslint-disable-line react-hooks/exhaustive-deps

  // track the spout and glass while lifted so the stream follows the animation
  useEffect(() => {
    if (!lifted) {
      setStream(null)
      return
    }
    let raf = 0
    const tick = () => {
      const svg = svgRef.current
      const spout = svg?.querySelector('.spout-tip')
      const glass = svg?.querySelector('.glass-top')
      const ctm = svg?.getScreenCTM()
      if (svg && spout && glass && ctm) {
        const inv = ctm.inverse()
        const toSvg = (el: Element) => {
          const r = el.getBoundingClientRect()
          return new DOMPoint(r.x + r.width / 2, r.y + r.height / 2).matrixTransform(inv)
        }
        const a = toSvg(spout)
        const b = toSvg(glass)
        const cx = a.x - 6
        const cy = a.y + (b.y - a.y) * 0.25
        setStream(`M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${b.x.toFixed(1)},${(b.y + 4).toFixed(1)}`)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [lifted])

  // quick trigger: open the chat after hovering for a moment
  useEffect(() => {
    if (!hover || !settings?.openChatOnHover || chatOpen) return
    const t = setTimeout(() => window.api.openChat(), 900)
    return () => clearTimeout(t)
  }, [hover, settings?.openChatOnHover, chatOpen])

  const setIgnore = (ignore: boolean) => {
    if (ignoring.current === ignore) return
    ignoring.current = ignore
    window.api.setIgnoreMouse(ignore)
  }

  // Click-through everywhere except the avatar itself (mouse moves are still forwarded to us).
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (drag.current) return
      const overAvatar = Boolean((e.target as Element | null)?.closest?.('[data-hit]'))
      setIgnore(!overAvatar)
      setHover((was) => {
        if (overAvatar && !was) setHoverLine(P.pick(P.HOVER))
        return overAvatar
      })
      // tickles: lots of fast back-and-forth over him
      const t = performance.now()
      const last = lastPos.current
      lastPos.current = { x: e.clientX, y: e.clientY, t }
      if (!overAvatar || !last || t - last.t > 120) return
      tickle.current.push({ t, d: Math.hypot(e.clientX - last.x, e.clientY - last.y) })
      tickle.current = tickle.current.filter((s) => t - s.t < 800)
      const dist = tickle.current.reduce((sum, s) => sum + s.d, 0)
      if (dist > 700 && Date.now() > tickleCooldown.current && !ACTIVE_MOODS.includes(state.current.mood)) {
        tickleCooldown.current = Date.now() + 4000
        tickle.current = []
        act.current.giggle()
      }
    }
    const onLeave = () => {
      if (drag.current) return
      setIgnore(true)
      setHover(false)
    }
    window.addEventListener('mousemove', onMove)
    document.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    // pointer capture retargets pointerup to the container, so remember what was pressed now
    drag.current = { sx: e.screenX, sy: e.screenY, moved: false, id: e.pointerId, target: e.target as Element, samples: [] }
    window.api.dragStart()
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.screenX - d.sx
    const dy = e.screenY - d.sy
    if (!d.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return
    d.moved = true
    const t = performance.now()
    d.samples.push({ x: e.screenX, y: e.screenY, t })
    d.samples = d.samples.filter((s) => t - s.t < 100)
    window.api.drag(dx, dy)
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    ;(e.currentTarget as Element).releasePointerCapture(d.id)
    window.api.dragEnd()
    if (d.moved) {
      // let go while moving fast = throw him
      const first = d.samples[0]
      const last = d.samples[d.samples.length - 1]
      const dt = last && first ? (last.t - first.t) / 1000 : 0
      if (dt > 0.015 && performance.now() - last.t < 80) {
        const vx = (last.x - first.x) / dt
        const vy = (last.y - first.y) / dt
        if (Math.hypot(vx, vy) > THROW_MIN_SPEED) window.api.throwAvatar(clamp(vx, -4000, 4000), clamp(vy, -4000, 4000))
      }
      return
    }
    const target = d.target
    if (target.closest?.('[data-glass]') && !busy) {
      setHover(false)
      return sip()
    }
    if (target.closest?.('[data-mint]')) return refill()
    if (target.closest?.('[data-sheep]')) return say(P.pick(P.SHEEP), 1800)
    // double-click = chaabi dance, single click = chat
    const t = Date.now()
    if (t - lastClick.current < DOUBLE_CLICK_MS) {
      clearTimeout(clickTimer.current)
      lastClick.current = 0
      return dance()
    }
    lastClick.current = t
    clickTimer.current = setTimeout(() => window.api.toggleChat(), DOUBLE_CLICK_MS - 40)
  }

  if (!settings) return null
  const style = settings.avatarStyle
  const hoverBubble = settings.showTooltip && hover && !chatOpen && mood === 'idle'
  const status = [
    stats && `🫖 ${Math.round(stats.teaLevel)} %`,
    stats && stats.streak > 1 && `🔥 ${stats.streak} j`,
    iftar ? `🌙 Ftour ${hhmm(iftar)}` : event?.title
  ]
    .filter(Boolean)
    .join(' · ')
  const text = busy ? thinkingLine : (bubble?.text ?? (hoverBubble ? hoverLine : null))
  const totalDays = stats?.totalDays ?? 0

  return (
    <div
      className="relative h-full w-full"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onContextMenu={(e) => {
        e.preventDefault()
        window.api.contextMenu()
      }}
    >
      {text && (
        <div
          key={busy ? 'busy' : (bubble?.key ?? 'hover')}
          className="bubble pointer-events-none absolute inset-x-1 top-1 z-10 mx-auto w-fit rounded-2xl bg-white px-3 py-1.5 text-center text-[11px] font-medium leading-snug text-slate-800 shadow-lg ring-1 ring-slate-900/5"
        >
          {text}
          {!busy && !bubble && hoverBubble && status && <div className="mt-0.5 text-[10px] font-normal text-slate-500">{status}</div>}
        </div>
      )}
      {pomo.phase !== 'idle' && <PomodoroPill pomo={pomo} now={now} />}
      <div className="absolute bottom-0 left-1/2" style={{ width: AVATAR_FIGURE.width, height: AVATAR_FIGURE.height, marginLeft: -AVATAR_FIGURE.width / 2 }}>
        {style === 'sprite' && (sprites.idle || sprites.hover) ? (
          <div data-hit className="flex h-full items-end justify-center">
            <img
              src={(lifted && sprites.hover) || sprites.idle || sprites.hover || ''}
              draggable={false}
              className="max-h-full max-w-full object-contain transition-transform duration-500"
              style={{ transform: lifted && !sprites.hover ? 'translateY(-6px) rotate(-3deg)' : undefined }}
              alt=""
            />
          </div>
        ) : (
          <AvatarFigure
            ref={svgRef}
            photoHead={style === 'photo'}
            lifted={lifted}
            pouring={pouring}
            busy={busy}
            animate={animate}
            stream={empty && !busy ? null : stream}
            lookX={look.x}
            lookY={look.y}
            mood={mood}
            night={night}
            fez={totalDays >= 30 || Boolean(event?.fez)}
            gold={totalDays >= 100}
            empty={empty}
            event={event?.kind ?? null}
            garland={event?.garland ?? null}
          />
        )}
      </div>
    </div>
  )
}

/** Three little glasses: the current one fills up as the 25 minutes go by. */
function PomodoroPill({ pomo, now }: { pomo: PomodoroState; now: number }) {
  const left = Math.max(0, pomo.endsAt - now)
  const progress = pomo.duration ? clamp(1 - left / pomo.duration, 0, 1) : 0
  const work = pomo.phase === 'work'
  const mm = Math.floor(left / 60_000)
  const ss = Math.floor((left % 60_000) / 1000)
  return (
    <div className="pomo-pill pointer-events-none absolute left-0.5 top-[76px] z-10 flex flex-col items-center gap-0.5 rounded-xl bg-white/95 px-1.5 py-1 shadow-md ring-1 ring-slate-900/5">
      <div className="flex gap-0.5">
        {[1, 2, 3].map((i) => {
          const fill = i < pomo.glass || (!work && i <= pomo.glass) ? 1 : i === pomo.glass && work ? progress : 0
          return (
            <svg key={i} width="12" height="16" viewBox="0 0 12 16">
              <defs>
                <clipPath id={`pg${i}`}>
                  <path d="M1,1 L11,1 L9.6,15 L2.4,15 Z" />
                </clipPath>
              </defs>
              <rect x="0" y={1 + 14 * (1 - fill)} width="12" height={14 * fill} fill="#c98a2e" clipPath={`url(#pg${i})`} />
              <path d="M1,1 L11,1 L9.6,15 L2.4,15 Z" fill="none" stroke={i === pomo.glass && work ? '#16825a' : '#9fb4c0'} strokeWidth="1" />
              <path d="M1.4,3.2 L10.6,3.2" stroke="#e1b44c" strokeWidth="1" />
            </svg>
          )
        })}
      </div>
      <div className="text-[10px] font-semibold tabular-nums leading-none text-slate-700">
        {mm}:{String(ss).padStart(2, '0')}
      </div>
      <div className="text-[9px] leading-none text-slate-500">{work ? `verre ${pomo.glass}/3` : pomo.phase === 'long-break' ? 'grande pause' : 'pause'}</div>
    </div>
  )
}
