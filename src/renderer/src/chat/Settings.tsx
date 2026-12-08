import { useEffect, useState } from 'react'
import { BADGES, MODELS, SHORTCUTS, type AvatarStyle, type Effort, type PublicSettings, type SettingsPatch, type Stats } from '../../../shared/types'
import { CITIES } from '../avatar/calendar'

const EFFORTS: { id: Effort; label: string }[] = [
  { id: 'low', label: 'Low – quick chat' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'xhigh', label: 'Extra high' },
  { id: 'max', label: 'Max' }
]

export default function Settings({ settings, onDone }: { settings: PublicSettings; onDone: () => void }) {
  const [key, setKey] = useState('')
  const [saved, setSaved] = useState<string | null>(null)
  const [prompt, setPrompt] = useState(settings.systemPrompt)
  const set = (patch: SettingsPatch) => window.api.setSettings(patch)

  const saveKey = async () => {
    if (!key.trim()) return
    await set({ apiKey: key.trim() })
    setKey('')
    setSaved('Key saved (encrypted with Windows DPAPI).')
  }

  return (
    <div className="chat-scroll flex-1 space-y-4 overflow-y-auto px-4 py-3 text-sm">
      <Notebook />

      <Section title="Mode du chat">
        <div className="grid grid-cols-2 gap-2">
          {([
            ['claudeai', 'claude.ai', 'Ton compte claude.ai (gratuit ou payant). Aucune clé.'],
            ['api', 'API Anthropic', 'Chat intégré, clé API + crédits Console.']
          ] as const).map(([id, title, desc]) => (
            <button
              key={id}
              onClick={() => set({ chatMode: id })}
              className={`rounded-xl border px-2.5 py-2 text-left text-xs transition ${settings.chatMode === id ? 'border-mint-500 bg-mint-50 text-slate-800' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}
            >
              <div className="font-semibold">{title}</div>
              <div className="mt-0.5 leading-snug">{desc}</div>
            </button>
          ))}
        </div>
        {settings.chatMode === 'claudeai' && (
          <p className="mt-2 text-xs text-slate-500">
            Clique sur l'avatar pour ouvrir claude.ai. Connecte-toi une fois, la session reste enregistrée.
            <button className="ml-1 text-mint-600 underline" onClick={() => window.api.openChat()}>Ouvrir maintenant</button>
          </p>
        )}
      </Section>

      {settings.chatMode === 'api' && (<>
      <Section title="Anthropic API key">
        <p className="mb-2 text-xs text-slate-500">
          {settings.keySource === 'settings' && <>Using the key saved here ({settings.keyHint}).</>}
          {settings.keySource === 'env' && <>Using ANTHROPIC_API_KEY from .env / environment ({settings.keyHint}).</>}
          {settings.keySource === 'none' && <>No key yet. Create one at console.anthropic.com → API keys.</>}
          {' '}Requests go straight from this app to api.anthropic.com.
        </p>
        <div className="flex gap-2">
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && saveKey()}
            placeholder={settings.hasStoredKey ? 'Paste a new key to replace' : 'sk-ant-…'}
            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-mint-500"
          />
          <button onClick={saveKey} className="rounded-lg bg-mint-600 px-3 text-xs font-medium text-white hover:bg-mint-700">
            Save
          </button>
        </div>
        {settings.hasStoredKey && (
          <button className="mt-1 text-xs text-slate-500 underline hover:text-red-600" onClick={() => { set({ apiKey: null }); setSaved('Key removed.') }}>
            Remove saved key
          </button>
        )}
        {saved && <p className="mt-1 text-xs text-mint-700">{saved}</p>}
      </Section>

      <Section title="Model">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-slate-500">
            Model
            <select className="mt-0.5 w-full rounded-lg border border-slate-200 px-1.5 py-1.5 text-xs text-slate-800" value={settings.model} onChange={(e) => set({ model: e.target.value })}>
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </label>
          <label className="text-xs text-slate-500">
            Effort
            <select className="mt-0.5 w-full rounded-lg border border-slate-200 px-1.5 py-1.5 text-xs text-slate-800" value={settings.effort} onChange={(e) => set({ effort: e.target.value as Effort })}>
              {EFFORTS.map((e) => (
                <option key={e.id} value={e.id}>{e.label}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="mt-2 block text-xs text-slate-500">
          System prompt
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onBlur={() => prompt !== settings.systemPrompt && set({ systemPrompt: prompt })}
            className="mt-0.5 w-full resize-none rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-mint-500"
          />
        </label>
      </Section>
      </>)}

      <Section title="Personnalité">
        <Toggle label="Petites phrases spontanées (Darija)" checked={settings.chatter} onChange={(v) => set({ chatter: v })} />
        <Toggle label="Rappel de pause atay après 50 min" checked={settings.breakReminders} onChange={(v) => set({ breakReminders: v })} />
        <Toggle label="Les yeux suivent la souris" checked={settings.followCursor} onChange={(v) => set({ followCursor: v })} />
        <Toggle label="Sons (verre, musique chaabi)" checked={settings.sounds} onChange={(v) => set({ sounds: v })} />
        <label className="flex items-center justify-between py-1 text-xs text-slate-600">
          Ville (heure du ftour pendant Ramadan)
          <select className="rounded-lg border border-slate-200 px-1.5 py-1 text-xs text-slate-800" value={settings.city} onChange={(e) => set({ city: e.target.value })}>
            {Object.keys(CITIES).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <p className="mt-1 text-[11px] leading-snug text-slate-400">
          Astuces : clique sur le verre pour une gorgée, sur la menthe pour refaire le thé, double-clic pour danser,
          chatouille-le avec la souris, et lance-le à travers l'écran 🪃
        </p>
      </Section>

      <Section title="Raccourcis clavier">
        <Toggle label="Activer les raccourcis globaux" checked={settings.shortcuts} onChange={(v) => set({ shortcuts: v })} />
        <ul className={`mt-1 space-y-1 text-xs ${settings.shortcuts ? 'text-slate-600' : 'text-slate-400'}`}>
          {SHORTCUTS.map((k) => (
            <li key={k.accel} className="flex items-center gap-2">
              <kbd className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px]">{k.accel}</kbd>
              {k.label}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Avatar">
        <div className="mb-2 flex gap-1 rounded-lg bg-slate-100 p-1 text-xs">
          {(['illustrated', 'photo', 'sprite'] as AvatarStyle[]).map((s) => (
            <button
              key={s}
              onClick={() => set({ avatarStyle: s })}
              className={`flex-1 rounded-md py-1 capitalize ${settings.avatarStyle === s ? 'bg-white font-medium shadow-sm' : 'text-slate-500'}`}
            >
              {s === 'photo' ? 'Photo head' : s === 'sprite' ? 'Custom sprite' : 'Illustrated'}
            </button>
          ))}
        </div>
        {settings.avatarStyle === 'sprite' && (
          <div className="mb-2 space-y-1 text-xs">
            <SpritePicker label="Idle image" value={settings.spriteIdle} onPick={(p) => set({ spriteIdle: p })} />
            <SpritePicker label="Hover image (teapot lifted)" value={settings.spriteHover} onPick={(p) => set({ spriteHover: p })} />
            <p className="text-slate-400">Transparent PNG / GIF / WebP, ideally 480×660 (the avatar's 240×330 at 2×).</p>
          </div>
        )}
        <Toggle label="Lift the teapot on hover" checked={settings.hoverAnimation} onChange={(v) => set({ hoverAnimation: v })} />
        <Toggle label="Show hover tooltip" checked={settings.showTooltip} onChange={(v) => set({ showTooltip: v })} />
        <Toggle label="Open chat when hovering (no click)" checked={settings.openChatOnHover} onChange={(v) => set({ openChatOnHover: v })} />
        <Toggle label="Always on top" checked={settings.alwaysOnTop} onChange={(v) => set({ alwaysOnTop: v })} />
        <Toggle label="Start with Windows" checked={settings.launchAtLogin} onChange={(v) => set({ launchAtLogin: v })} />
      </Section>

      <div className="flex justify-between pb-2">
        <button className="text-xs text-slate-400 hover:text-red-600" onClick={() => window.api.quit()}>
          Quit app
        </button>
        <button onClick={onDone} className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700">
          Back to chat
        </button>
      </div>
    </div>
  )
}

/** Atay's notebook: tea level, streaks, badges, pomodoro button. */
function Notebook() {
  const [stats, setStats] = useState<Stats | null>(null)
  useEffect(() => {
    window.api.getStats().then(setStats)
    return window.api.onStats(setStats)
  }, [])
  if (!stats) return null
  const tiles = [
    ['🔥', stats.streak, 'jours de suite'],
    ['🏆', stats.bestStreak, 'record'],
    ['📅', stats.totalDays, 'jours ensemble'],
    ['🍵', stats.glasses, 'verres'],
    ['⏱️', stats.pomodoros, 'pomodoros'],
    ['💃', stats.dances, 'danses']
  ] as const
  return (
    <Section title="Carnet d'Atay">
      <div className="mb-2 flex items-center gap-2 text-xs text-slate-600">
        <span>🫖 Berrad</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-400 transition-all" style={{ width: `${stats.teaLevel}%` }} />
        </div>
        <span className="w-9 text-right tabular-nums">{Math.round(stats.teaLevel)} %</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {tiles.map(([icon, n, label]) => (
          <div key={label} className="rounded-lg bg-slate-50 px-2 py-1.5 text-center">
            <div className="text-sm font-semibold text-slate-800">{icon} {n}</div>
            <div className="text-[10px] text-slate-500">{label}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-8 gap-1">
        {BADGES.map((b) => {
          const got = Boolean(stats.badges[b.id])
          return (
            <div
              key={b.id}
              title={`${b.label} : ${b.desc}${got ? ` (obtenu le ${stats.badges[b.id]})` : ''}`}
              className={`flex aspect-square items-center justify-center rounded-md text-base ${got ? 'bg-amber-50 ring-1 ring-amber-300' : 'bg-slate-100 opacity-40 grayscale'}`}
            >
              {b.icon}
            </div>
          )
        })}
      </div>
      <p className="mt-1 text-[10px] text-slate-400">
        {Object.keys(stats.badges).length}/{BADGES.length} badges · survole un badge pour le détail
      </p>
      <button
        className="mt-2 w-full rounded-lg bg-mint-600 py-1.5 text-xs font-semibold text-white hover:bg-mint-700"
        onClick={() => window.api.pomodoro('start')}
      >
        🫖 Lancer un pomodoro des 3 verres
      </button>
    </Section>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{title}</h3>
      {children}
    </section>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between py-1 text-xs text-slate-600">
      {label}
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 rounded-full transition-colors ${checked ? 'bg-mint-500' : 'bg-slate-300'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? 'left-[18px]' : 'left-0.5'}`} />
      </button>
    </label>
  )
}

function SpritePicker({ label, value, onPick }: { label: string; value: string; onPick: (p: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-40 shrink-0 text-slate-600">{label}</span>
      <span className="min-w-0 flex-1 truncate text-slate-400" title={value}>{value || 'none'}</span>
      <button
        className="rounded-md border border-slate-200 px-2 py-0.5 hover:bg-slate-50"
        onClick={async () => {
          const p = await window.api.pickSprite()
          if (p) onPick(p)
        }}
      >
        Choose…
      </button>
    </div>
  )
}
