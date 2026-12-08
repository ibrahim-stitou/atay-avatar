import { useEffect, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { MODELS, type ChatLine, type PublicSettings } from '../../../shared/types'
import Settings from './Settings'

interface Line extends ChatLine {
  pending?: boolean
  error?: boolean
}

const newId = () => Math.random().toString(36).slice(2)

const SUGGESTIONS = [
  { icon: '🫖', text: "Donne-moi la recette d'un atay parfait" },
  { icon: '✍️', text: 'Aide-moi à écrire un e-mail professionnel' },
  { icon: '💡', text: 'Explique-moi un concept simplement' },
  { icon: '🗓️', text: "Aide-moi à organiser ma journée" }
]

function welcome(): string {
  const h = new Date().getHours()
  if (h >= 5 && h < 12) return 'Sbah lkhir ! ☀️'
  if (h >= 12 && h < 18) return 'Salam, labas ? 🍵'
  return 'Msa lkhir ! 🌙'
}

export default function ChatApp() {
  const [settings, setSettings] = useState<PublicSettings | null>(null)
  const [lines, setLines] = useState<Line[]>([])
  const [input, setInput] = useState('')
  const [streamId, setStreamId] = useState<string | null>(null)
  const [view, setView] = useState<'chat' | 'settings'>('chat')
  const scroller = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    window.api.getSettings().then((s) => {
      setSettings(s)
      if (s.keySource === 'none') setView('settings')
    })
    window.api.history().then(setLines)
    const offs = [
      window.api.onSettings(setSettings),
      window.api.onFocus((showSettings) => {
        if (showSettings) setView('settings')
        else setTimeout(() => inputRef.current?.focus(), 30)
      }),
      window.api.onStream((e) => {
        setLines((prev) => {
          const next = [...prev]
          const last = next[next.length - 1]
          if (!last || last.role !== 'assistant' || !last.pending) return prev
          if (e.type === 'text') next[next.length - 1] = { ...last, text: last.text + e.text }
          else if (e.type === 'done') {
            if (e.stopReason === 'refusal') {
              // the user turn was dropped server-side in history; mirror that here
              next.splice(next.length - 2, 2, { role: 'assistant', text: '', note: e.note, error: true })
            } else if (e.stopReason === 'aborted' && !last.text.trim()) {
              next.splice(next.length - 2, 2)
            } else next[next.length - 1] = { ...last, pending: false, model: e.model, note: e.note }
          } else if (e.type === 'error') {
            next.splice(next.length - 2, 2, { role: 'assistant', text: '', note: e.message, error: true })
          }
          return next
        })
        if (e.type !== 'text') setStreamId(null)
      })
    ]
    return () => offs.forEach((off) => off())
  }, [])

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight })
  }, [lines])

  const send = (preset?: string) => {
    const text = (preset ?? input).trim()
    if (!text || streamId) return
    const id = newId()
    setLines((prev) => [
      ...prev.filter((l) => !l.error),
      { role: 'user', text },
      { role: 'assistant', text: '', pending: true }
    ])
    setInput('')
    setStreamId(id)
    window.api.send(id, text)
  }

  const clear = async () => {
    if (streamId) window.api.abort(streamId)
    await window.api.clearHistory()
    setLines([])
    inputRef.current?.focus()
  }

  if (!settings) return null
  const modelLabel = MODELS.find((m) => m.id === settings.model)?.label ?? settings.model

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 text-slate-800 shadow-2xl backdrop-blur-xl">
      {/* header */}
      <div className="zellige drag flex items-center gap-2 border-b border-slate-100 px-3 py-2">
        <img src="avatar/face.png" className="h-7 w-7 rounded-full object-cover object-top ring-2 ring-mint-500/40" alt="" />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-sm font-semibold">Atay chat</div>
          <select
            className="no-drag -ml-0.5 max-w-full cursor-pointer bg-transparent text-[11px] text-slate-500 outline-none hover:text-slate-800"
            value={settings.model}
            onChange={(e) => window.api.setSettings({ model: e.target.value })}
            title="Model"
          >
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label} — {m.note}
              </option>
            ))}
            {!MODELS.some((m) => m.id === settings.model) && <option value={settings.model}>{modelLabel}</option>}
          </select>
        </div>
        <IconButton title="New chat" onClick={clear}>
          <path d="M12 5v14M5 12h14" />
        </IconButton>
        <IconButton title="Settings" active={view === 'settings'} onClick={() => setView(view === 'settings' ? 'chat' : 'settings')}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </IconButton>
        <IconButton title="Close" onClick={() => window.api.closeChat()}>
          <path d="M6 6l12 12M18 6L6 18" />
        </IconButton>
      </div>

      {view === 'settings' ? (
        <Settings settings={settings} onDone={() => setView('chat')} />
      ) : (
        <>
          <div ref={scroller} className="chat-scroll flex-1 space-y-3 overflow-y-auto px-3 py-3 select-text">
            {lines.length === 0 && (
              <div className="mt-6 text-center text-sm text-slate-500">
                <div className="mb-1 text-3xl">🫖</div>
                <div className="text-base font-semibold text-slate-700">{welcome()}</div>
                <div className="mb-4 text-xs text-slate-400">Sers-toi un verre et pose ta question.</div>
                <div className="grid grid-cols-2 gap-2 text-left">
                  {SUGGESTIONS.map((sg) => (
                    <button
                      key={sg.text}
                      onClick={() => send(sg.text)}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-600 transition hover:-translate-y-0.5 hover:border-mint-500 hover:text-slate-800 hover:shadow-sm"
                    >
                      <span className="mr-1">{sg.icon}</span>
                      {sg.text}
                    </button>
                  ))}
                </div>
                {settings.keySource === 'none' && (
                  <button className="mt-3 block w-full text-mint-600 underline" onClick={() => setView('settings')}>
                    Add your Anthropic API key first
                  </button>
                )}
              </div>
            )}
            {lines.map((l, i) => (
              <Bubble key={i} line={l} />
            ))}
          </div>

          <div className="border-t border-slate-100 p-2">
            <div className="flex items-end gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1.5 focus-within:border-mint-500 focus-within:ring-2 focus-within:ring-mint-500/15">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                placeholder="Écris ton message…"
                className="max-h-32 min-h-[24px] flex-1 resize-none bg-transparent py-0.5 text-sm outline-none placeholder:text-slate-400"
                onChange={(e) => {
                  setInput(e.target.value)
                  e.target.style.height = 'auto'
                  e.target.style.height = `${e.target.scrollHeight}px`
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    send()
                  }
                  if (e.key === 'Escape') window.api.closeChat()
                }}
              />
              {streamId ? (
                <button
                  className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-700"
                  onClick={() => window.api.abort(streamId)}
                >
                  Stop
                </button>
              ) : (
                <button
                  className="rounded-lg bg-mint-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-mint-700 disabled:opacity-40"
                  disabled={!input.trim()}
                  onClick={() => send()}
                >
                  Send
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function Bubble({ line }: { line: Line }) {
  if (line.role === 'user')
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-mint-600 px-3 py-2 text-sm text-white">
          {line.text}
        </div>
      </div>
    )
  if (line.error)
    return <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{line.note}</div>
  return (
    <div className="flex flex-col items-start">
      <div className="md max-w-[92%] rounded-2xl rounded-bl-md bg-slate-100 px-3 py-2 text-sm leading-relaxed">
        {line.text ? (
          <Markdown
            remarkPlugins={[remarkGfm]}
            components={{ a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer" className="text-mint-700 underline">{children}</a> }}
          >
            {line.text}
          </Markdown>
        ) : (
          <span className="flex items-center gap-2 text-xs text-slate-400">
            <svg className="pour-mini" width="26" height="22" viewBox="0 0 26 22">
              <g className="pot">
                <path d="M6,12 C5,18 8,20 12,20 C16,20 19,18 18,12 C17,9 7,9 6,12 Z" fill="#b8c1ca" />
                <path d="M8,10 C8,5 16,5 16,10 Z" fill="#cfd6dc" />
                <circle cx="12" cy="4.5" r="1.4" fill="#e9c46a" />
                <path d="M6,14 C3,13 2,10 1,8" stroke="#9aa4ad" strokeWidth="1.8" fill="none" strokeLinecap="round" />
                <path d="M18,12 C22,12 22,18 18,18" stroke="#9aa4ad" strokeWidth="1.4" fill="none" />
              </g>
              <circle className="drop" cx="2" cy="12" r="1.1" fill="#c98a2e" />
              <circle className="drop d2" cx="2" cy="12" r="1.1" fill="#c98a2e" />
            </svg>
            ça infuse…
          </span>
        )}
      </div>
      {line.note && !line.pending && <div className="mt-0.5 pl-1 text-[10px] text-slate-400">{line.note}</div>}
    </div>
  )
}

function IconButton(props: { title: string; onClick: () => void; active?: boolean; children: React.ReactNode }) {
  return (
    <button
      title={props.title}
      onClick={props.onClick}
      className={`no-drag rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 ${props.active ? 'bg-slate-100 text-slate-800' : ''}`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {props.children}
      </svg>
    </button>
  )
}
