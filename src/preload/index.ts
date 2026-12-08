import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type {
  ChatLine,
  PomodoroEvent,
  PomodoroState,
  PublicSettings,
  SettingsPatch,
  SpriteImages,
  StatEvent,
  Stats,
  StreamEvent,
  TrackResult
} from '../shared/types'

function on<T extends unknown[]>(channel: string, cb: (...args: T) => void): () => void {
  const h = (_e: IpcRendererEvent, ...args: unknown[]) => cb(...(args as T))
  ipcRenderer.on(channel, h)
  return () => ipcRenderer.removeListener(channel, h)
}

const api = {
  // avatar window
  setIgnoreMouse: (ignore: boolean) => ipcRenderer.send('avatar:ignore-mouse', ignore),
  dragStart: () => ipcRenderer.send('avatar:drag-start'),
  drag: (dx: number, dy: number) => ipcRenderer.send('avatar:drag', dx, dy),
  dragEnd: () => ipcRenderer.send('avatar:drag-end'),
  contextMenu: () => ipcRenderer.send('avatar:context-menu'),
  onBusy: (cb: (busy: boolean) => void) => on('avatar:busy', cb),
  onChatVisibility: (cb: (visible: boolean) => void) => on('chat:visibility', cb),
  onCursor: (cb: (x: number, y: number) => void) => on('avatar:cursor', cb),
  onMood: (cb: (mood: 'cheers' | 'oops' | 'calm') => void) => on('avatar:mood', cb),
  launchedAtLogin: (): Promise<boolean> => ipcRenderer.invoke('app:launched-at-login'),
  loadSprites: (): Promise<SpriteImages> => ipcRenderer.invoke('sprite:load'),
  throwAvatar: (vx: number, vy: number) => ipcRenderer.send('avatar:throw', vx, vy),
  onFlight: (cb: (phase: 'start' | 'land', bounces: number) => void) => on('avatar:flight', cb),
  onSay: (cb: (text: string) => void) => on('avatar:say', cb),
  onAction: (cb: (action: 'dance' | 'refill') => void) => on('avatar:action', cb),
  // notebook (tea level, streaks, badges)
  getStats: (): Promise<Stats> => ipcRenderer.invoke('stats:get'),
  track: (ev: StatEvent): Promise<TrackResult> => ipcRenderer.invoke('stats:track', ev),
  onStats: (cb: (s: Stats) => void) => on('stats:changed', cb),
  // pomodoro des 3 verres
  getPomodoro: (): Promise<PomodoroState> => ipcRenderer.invoke('pomodoro:get'),
  pomodoro: (action: 'start' | 'stop' | 'skip') => ipcRenderer.send('pomodoro:action', action),
  onPomodoro: (cb: (s: PomodoroState, ev: PomodoroEvent) => void) => on('pomodoro:state', cb),
  // screen capture overlay
  onCaptureImage: (cb: (dataUrl: string) => void) => on('capture:image', cb),
  captureDone: (rect: { x: number; y: number; width: number; height: number } | null) => ipcRenderer.send('capture:done', rect),
  // chat window
  toggleChat: () => ipcRenderer.send('chat:toggle'),
  openChat: (settings = false) => ipcRenderer.send('chat:open', settings),
  closeChat: () => ipcRenderer.send('chat:close'),
  history: (): Promise<ChatLine[]> => ipcRenderer.invoke('chat:history'),
  clearHistory: (): Promise<void> => ipcRenderer.invoke('chat:clear'),
  send: (id: string, text: string) => ipcRenderer.send('chat:send', id, text),
  abort: (id: string) => ipcRenderer.send('chat:abort', id),
  onStream: (cb: (e: StreamEvent) => void) => on('chat:event', cb),
  onFocus: (cb: (settings: boolean) => void) => on('chat:focus', cb),
  // settings
  getSettings: (): Promise<PublicSettings> => ipcRenderer.invoke('settings:get'),
  setSettings: (patch: SettingsPatch): Promise<PublicSettings> => ipcRenderer.invoke('settings:set', patch),
  onSettings: (cb: (s: PublicSettings) => void) => on('settings:changed', cb),
  pickSprite: (): Promise<string | null> => ipcRenderer.invoke('sprite:pick'),
  quit: () => ipcRenderer.send('app:quit')
}

export type Api = typeof api
contextBridge.exposeInMainWorld('api', api)
