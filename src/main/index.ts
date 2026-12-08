import { app, BrowserWindow, dialog, globalShortcut, ipcMain, Menu, nativeImage, Notification, screen, shell, Tray } from 'electron'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { AVATAR_WINDOW, type PomodoroEvent, type PomodoroState, type SettingsPatch, type SpriteImages, type StatEvent, type StreamEvent } from '../shared/types'
import { abort, clearHistory, getLines, loadHistory, send } from './claude'
import { captureRegion, registerCaptureIpc } from './capture'
import { getConfig, getPosition, loadEnv, publicSettings, savePosition, updateConfig } from './config'
import { onPomodoro, pomodoroRunning, pomodoroState, skipPomodoroPhase, startPomodoro, stopPomodoro, togglePomodoro } from './pomodoro'
import { getStats, track } from './stats'

const CHAT_SIZE = { width: 380, height: 560 }
const WEB_SIZE = { width: 440, height: 680 }
const CLAUDE_URL = 'https://claude.ai/new'
// Hosts the claude.ai window may navigate to (sign-in included); anything else opens in the browser.
const WEB_HOSTS = [/(^|\.)claude\.ai$/, /(^|\.)anthropic\.com$/, /^accounts\.google\.com$/, /^appleid\.apple\.com$/, /(^|\.)stripe\.com$/]

let avatarWin: BrowserWindow | null = null
let chatWin: BrowserWindow | null = null
let webWin: BrowserWindow | null = null
let quitting = false
let tray: Tray | null = null
let dragStart: { x: number; y: number } | null = null
let cursorTimer: NodeJS.Timeout | null = null
let flight: NodeJS.Timeout | null = null
const launchedAtLogin = process.argv.includes('--autostart')

if (!app.requestSingleInstanceLock()) app.quit()
app.on('second-instance', () => avatarWin?.show())
app.setAppUserModelId('local.atay.avatar')

function iconPath(): string | undefined {
  const candidates = [
    join(process.resourcesPath ?? '', 'resources', 'icon.png'),
    join(app.getAppPath(), 'resources', 'icon.png')
  ]
  return candidates.find((p) => existsSync(p))
}

function load(win: BrowserWindow, view: 'avatar' | 'chat' | 'capture'): void {
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(`${process.env.ELECTRON_RENDERER_URL}#${view}`)
  else win.loadFile(join(__dirname, '../renderer/index.html'), { hash: view })
}

const webPreferences = () => ({
  preload: join(__dirname, '../preload/index.js'),
  sandbox: true,
  contextIsolation: true,
  nodeIntegration: false
})

function avatarSize() {
  return { ...AVATAR_WINDOW }
}

/**
 * Always move the avatar with setBounds and its fixed size: on Windows at 125 % scaling,
 * setPosition() grows a frameless window by ~1px per call, so dragging made him bigger and bigger.
 */
function moveAvatar(x: number, y: number): void {
  avatarWin?.setBounds({ x: Math.round(x), y: Math.round(y), ...avatarSize() })
}

function createAvatarWindow(): void {
  const { width, height } = avatarSize()
  const wa = screen.getPrimaryDisplay().workArea
  const saved = getPosition()
  const onScreen =
    saved && screen.getAllDisplays().some((d) => {
      const b = d.workArea
      return saved.x > b.x - width / 2 && saved.x < b.x + b.width - width / 2 && saved.y > b.y - 20 && saved.y < b.y + b.height - 40
    })
  const pos = onScreen ? saved! : { x: wa.x + wa.width - width - 40, y: wa.y + wa.height - height - 10 }

  avatarWin = new BrowserWindow({
    width,
    height,
    x: pos.x,
    y: pos.y,
    minWidth: width,
    maxWidth: width,
    minHeight: height,
    maxHeight: height,
    frame: false,
    transparent: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: getConfig().alwaysOnTop,
    backgroundColor: '#00000000',
    webPreferences: webPreferences()
  })
  if (getConfig().alwaysOnTop) avatarWin.setAlwaysOnTop(true, 'floating')
  // Transparent pixels let clicks through to the desktop; the renderer turns this off over the avatar.
  avatarWin.setIgnoreMouseEvents(true, { forward: true })
  load(avatarWin, 'avatar')
  // fixed size: no page zoom either (Chromium shares zoom between pages of the same origin, like the chat)
  avatarWin.webContents.setVisualZoomLevelLimits(1, 1)
  avatarWin.webContents.on('did-finish-load', () => avatarWin?.webContents.setZoomFactor(1))
  avatarWin.on('closed', () => (avatarWin = null))
  // always-on widget: if the page ever crashes, bring it straight back
  avatarWin.webContents.on('render-process-gone', () => avatarWin?.webContents.reload())
  startCursorFeed()
}

/** Feeds the cursor position (relative to the avatar window) so the eyes can follow it. */
function startCursorFeed(): void {
  if (cursorTimer) clearInterval(cursorTimer)
  let last = ''
  cursorTimer = setInterval(() => {
    if (!avatarWin || !avatarWin.isVisible()) return
    const c = screen.getCursorScreenPoint()
    const b = avatarWin.getBounds()
    const key = `${c.x},${c.y}`
    if (key === last) return
    last = key
    avatarWin.webContents.send('avatar:cursor', (c.x - b.x) / b.width, (c.y - b.y) / b.height)
  }, 70)
}

/** Start with Windows. Works for the installed app, the portable .exe and `npm run start`. */
function applyLoginItem(enabled: boolean): void {
  const exe = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath
  const args = app.isPackaged ? ['--autostart'] : [app.getAppPath(), '--autostart']
  app.setLoginItemSettings({ openAtLogin: enabled, path: exe, args, name: 'AtayAvatar' })
}

function placeNextToAvatar(win: BrowserWindow | null, size: { width: number; height: number }): void {
  if (!avatarWin || !win) return
  const a = avatarWin.getBounds()
  const wa = screen.getDisplayMatching(a).workArea
  let x = a.x - size.width + 18
  if (x < wa.x) x = a.x + a.width - 18
  let y = a.y + a.height - size.height - 20
  x = Math.max(wa.x, Math.min(x, wa.x + wa.width - size.width))
  y = Math.max(wa.y, Math.min(y, wa.y + wa.height - size.height))
  win.setBounds({ x: Math.round(x), y: Math.round(y), ...size })
}

function placeChat(): void {
  placeNextToAvatar(chatWin, CHAT_SIZE)
}

const isWebHost = (url: string) => {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && WEB_HOSTS.some((re) => re.test(u.hostname))
  } catch {
    return false
  }
}

/**
 * claude.ai in its own window: the user signs in once with a normal claude.ai account
 * (free or paid). The session lives in a persistent, isolated partition. The page gets
 * no preload and no Node access - it is just a browser tab.
 */
function createWebWindow(): void {
  const icon = iconPath()
  webWin = new BrowserWindow({
    ...WEB_SIZE,
    show: false,
    title: 'Atay · Claude',
    icon,
    autoHideMenuBar: true,
    minWidth: 360,
    minHeight: 480,
    skipTaskbar: false,
    alwaysOnTop: getConfig().alwaysOnTop,
    backgroundColor: '#faf9f5',
    webPreferences: { partition: 'persist:claudeai', sandbox: true, contextIsolation: true, nodeIntegration: false }
  })
  webWin.removeMenu()
  if (getConfig().alwaysOnTop) webWin.setAlwaysOnTop(true, 'floating')
  // a plain Chrome user agent, so sign-in pages treat the window like a normal browser
  const ua = webWin.webContents.getUserAgent().replace(/\s(Electron|atay-avatar|Atay Avatar)\/\S+/g, '')
  webWin.webContents.setUserAgent(ua)
  webWin.webContents.setWindowOpenHandler(({ url }) => {
    if (isWebHost(url)) return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true } } // sign-in pop-ups
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  webWin.webContents.on('will-navigate', (e, url) => {
    if (isWebHost(url)) return
    e.preventDefault()
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
  })
  webWin.webContents.on('did-fail-load', (_e, code, _desc, url) => {
    if (code === -3) return // aborted (normal during redirects)
    setTimeout(() => webWin?.webContents.loadURL(url || CLAUDE_URL), 5000) // offline at boot: retry
  })
  webWin.webContents.on('render-process-gone', () => webWin?.webContents.reload())
  // closing only hides it: the page and the session stay warm
  webWin.on('close', (e) => {
    if (quitting) return
    e.preventDefault()
    webWin?.hide()
  })
  webWin.on('closed', () => (webWin = null))
  webWin.on('show', () => avatarWin?.webContents.send('chat:visibility', true))
  webWin.on('hide', () => avatarWin?.webContents.send('chat:visibility', false))
  void webWin.webContents.loadURL(CLAUDE_URL)
}

function showWeb(): void {
  if (!webWin) createWebWindow()
  if (!webWin!.isVisible()) placeNextToAvatar(webWin, WEB_SIZE)
  webWin!.show()
  webWin!.focus()
}

function createChatWindow(): void {
  chatWin = new BrowserWindow({
    ...CHAT_SIZE,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: getConfig().alwaysOnTop,
    backgroundColor: '#00000000',
    webPreferences: webPreferences()
  })
  if (getConfig().alwaysOnTop) chatWin.setAlwaysOnTop(true, 'floating')
  load(chatWin, 'chat')
  // links in Claude's replies open in the default browser, never inside the app
  chatWin.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  chatWin.webContents.on('will-navigate', (e) => e.preventDefault())
  chatWin.on('closed', () => (chatWin = null))
  chatWin.webContents.on('render-process-gone', () => chatWin?.webContents.reload())
  chatWin.on('show', () => avatarWin?.webContents.send('chat:visibility', true))
  chatWin.on('hide', () => avatarWin?.webContents.send('chat:visibility', false))
}

function showChat(settings = false): void {
  if (!chatWin) createChatWindow()
  placeChat()
  chatWin!.show()
  chatWin!.focus()
  chatWin!.webContents.send('chat:focus', settings)
}

const useWeb = () => getConfig().chatMode !== 'api'

function openConversation(): void {
  if (useWeb()) showWeb()
  else showChat()
}

function toggleChat(): void {
  if (useWeb()) {
    if (webWin?.isVisible() && webWin.isFocused()) webWin.hide()
    else showWeb()
    return
  }
  if (chatWin?.isVisible()) chatWin.hide()
  else showChat()
}

function toggleAvatar(): void {
  if (!avatarWin) return
  if (avatarWin.isVisible()) avatarWin.hide()
  else avatarWin.showInactive()
}

const sayOnAvatar = (text: string) => avatarWin?.webContents.send('avatar:say', text)

/** Thrown avatar: gravity, bounces off the screen edges, lands on the taskbar. */
function stopFlight(): void {
  if (flight) clearInterval(flight)
  flight = null
}

function throwAvatar(vx: number, vy: number): void {
  if (!avatarWin) return
  stopFlight()
  let [x, y] = avatarWin.getPosition()
  let last = Date.now()
  const startedAt = last
  let bounces = 0
  avatarWin.webContents.send('avatar:flight', 'start', 0)
  flight = setInterval(() => {
    if (!avatarWin) return stopFlight()
    const now = Date.now()
    const dt = Math.min(0.04, (now - last) / 1000)
    last = now
    const { width, height } = avatarSize()
    const wa = screen.getDisplayNearestPoint({ x: Math.round(x + width / 2), y: Math.round(y + height / 2) }).workArea
    const minX = wa.x
    const maxX = wa.x + wa.width - width
    const floor = wa.y + wa.height - height
    const ceil = wa.y - 40
    vy += 2600 * dt
    x += vx * dt
    y += vy * dt
    if (x < minX || x > maxX) {
      x = x < minX ? minX : maxX
      vx = -vx * 0.55
      bounces++
    }
    if (y < ceil) {
      y = ceil
      vy = -vy * 0.4
    }
    let grounded = false
    if (y >= floor) {
      y = floor
      grounded = true
      if (vy > 260) {
        vy = -vy * 0.42
        bounces++
      } else vy = 0
      vx *= 0.84
    }
    moveAvatar(x, y)
    if ((grounded && vy === 0 && Math.abs(vx) < 25) || now - startedAt > 6000) {
      stopFlight()
      savePosition(...(avatarWin.getPosition() as [number, number]))
      if (chatWin?.isVisible()) placeChat()
      if (webWin?.isVisible()) placeNextToAvatar(webWin, WEB_SIZE)
      avatarWin.webContents.send('avatar:flight', 'land', bounces)
    }
  }, 16)
}

/** Ctrl+Alt+S: grab a region of the screen and hand it to Claude. */
async function captureToClaude(): Promise<void> {
  const ok = await captureRegion({
    hide: [avatarWin, chatWin, webWin],
    create: (bounds) => {
      const win = new BrowserWindow({
        ...bounds,
        show: false,
        frame: false,
        resizable: false,
        movable: false,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        skipTaskbar: true,
        enableLargerThanScreen: true,
        backgroundColor: '#000000',
        webPreferences: webPreferences()
      })
      win.setAlwaysOnTop(true, 'screen-saver')
      win.setBounds(bounds)
      load(win, 'capture')
      return win
    }
  })
  if (!ok) return
  if (!useWeb()) {
    sayOnAvatar("Capture copiée 📋 (le chat API ne prend pas encore d'images : colle-la dans claude.ai)")
    return
  }
  showWeb()
  const wc = webWin!.webContents
  if (wc.isLoading()) await new Promise<void>((r) => wc.once('did-stop-loading', () => r()))
  await new Promise((r) => setTimeout(r, 250))
  // put the cursor in claude.ai's message box and paste the image there
  const focused = await wc
    .executeJavaScript(
      `(() => { const el = document.querySelector('div[contenteditable="true"], textarea'); if (!el) return false; el.focus(); return true })()`
    )
    .catch(() => false)
  if (focused) {
    wc.paste()
    sayOnAvatar('📸 Capture envoyée à Claude, pose ta question !')
  } else sayOnAvatar('📸 Capture copiée : fais Ctrl+V dans claude.ai')
}

const SHORTCUT_ACTIONS: Record<string, () => void> = {
  'Ctrl+Alt+A': () => toggleChat(),
  'Ctrl+Alt+S': () => void captureToClaude(),
  'Ctrl+Alt+P': () => togglePomodoro(),
  'Ctrl+Alt+H': () => toggleAvatar()
}

function applyShortcuts(enabled: boolean): void {
  globalShortcut.unregisterAll()
  if (!enabled) return
  for (const [accel, run] of Object.entries(SHORTCUT_ACTIONS)) {
    if (!globalShortcut.register(accel, run)) console.warn(`shortcut ${accel} is taken by another app`)
  }
}

const POMODORO_NOTES: Record<PomodoroEvent, [string, string] | null> = {
  start: ['1er verre : amer comme la vie ☕', '25 minutes de concentration. Yallah !'],
  glass: ['Verre suivant 🫖', 'On reprend : 25 minutes.'],
  break: ['Pause atay 🌿', '5 minutes : lève-toi, étire-toi, bois un verre.'],
  'long-break': ['3 verres bus ! 🏆', 'Grande pause de 15 minutes. Bsaha !'],
  done: ['Pause terminée', 'Un autre pomodoro ? Ctrl+Alt+P'],
  stop: null
}

function onPomodoroChange(s: PomodoroState, ev: PomodoroEvent): void {
  avatarWin?.webContents.send('pomodoro:state', s, ev)
  const note = POMODORO_NOTES[ev]
  const title =
    ev === 'glass' ? (s.glass === 2 ? "2e verre : fort comme l'amour ❤️" : '3e verre : doux comme la mort 🍯') : note?.[0]
  if (note && title && ev !== 'start' && Notification.isSupported()) {
    new Notification({ title, body: note[1], icon: iconPath(), silent: true }).show()
  }
  tray?.setToolTip(s.phase === 'idle' ? 'Atay Avatar' : `Atay Avatar · ${s.phase === 'work' ? `verre ${s.glass}/3` : 'pause'}`)
  buildTrayMenu()
}

function broadcastSettings(): void {
  const s = publicSettings()
  for (const w of [avatarWin, chatWin]) w?.webContents.send('settings:changed', s)
}

function applySettings(): void {
  const c = getConfig()
  for (const w of [avatarWin, chatWin, webWin]) {
    if (!w) continue
    w.setAlwaysOnTop(c.alwaysOnTop, 'floating')
  }
  if (avatarWin) {
    const b = avatarWin.getBounds()
    const { width, height } = avatarSize()
    if (b.width !== width || b.height !== height) {
      // keep the avatar's feet where they were
      avatarWin.setBounds({ x: b.x + Math.round((b.width - width) / 2), y: b.y + b.height - height, width, height })
      placeChat()
    }
  }
  if (!useWeb()) webWin?.hide()
  applyShortcuts(c.shortcuts)
  // dev server builds (npm run dev) can't start on their own, so only register real builds
  if (!process.env.ELECTRON_RENDERER_URL) applyLoginItem(c.launchAtLogin)
  buildTrayMenu()
}

function createTray(): void {
  const p = iconPath()
  const img = p ? nativeImage.createFromPath(p).resize({ width: 16, height: 16 }) : nativeImage.createEmpty()
  tray = new Tray(img)
  tray.setToolTip('Atay Avatar')
  buildTrayMenu()
  tray.on('click', () => toggleChat())
}

function buildTrayMenu(): void {
  if (!tray) return
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: useWeb() ? 'Ouvrir Claude (claude.ai)' : 'Open chat', click: () => openConversation() },
      { label: 'Réglages et carnet d\'Atay…', click: () => showChat(true) },
      { type: 'separator' },
      ...(pomodoroRunning()
        ? [
            { label: `⏭  Passer à l'étape suivante`, click: () => skipPomodoroPhase() },
            { label: '⏹  Arrêter le pomodoro', accelerator: 'Ctrl+Alt+P', click: () => stopPomodoro() }
          ]
        : [{ label: '🫖  Pomodoro des 3 verres', accelerator: 'Ctrl+Alt+P', click: () => startPomodoro() }]),
      { label: "📸  Capturer l'écran pour Claude", accelerator: 'Ctrl+Alt+S', click: () => void captureToClaude() },
      { label: '💃  Danser le chaabi', click: () => avatarWin?.webContents.send('avatar:action', 'dance') },
      { label: '🌿  Refaire le thé', click: () => avatarWin?.webContents.send('avatar:action', 'refill') },
      { type: 'separator' },
      ...(useWeb()
        ? [
            { label: 'Recharger claude.ai', click: () => webWin?.webContents.loadURL(CLAUDE_URL) },
            { label: 'Ouvrir claude.ai dans le navigateur', click: () => void shell.openExternal(CLAUDE_URL) }
          ]
        : []),
      { label: 'Show / hide avatar', accelerator: 'Ctrl+Alt+H', click: () => toggleAvatar() },
      {
        label: 'Reset avatar position',
        click: () => {
          if (!avatarWin) return
          const wa = screen.getPrimaryDisplay().workArea
          const { width, height } = avatarSize()
          moveAvatar(wa.x + wa.width - width - 40, wa.y + wa.height - height - 10)
          savePosition(...(avatarWin.getPosition() as [number, number]))
          placeChat()
        }
      },
      {
        label: 'Start with Windows',
        type: 'checkbox',
        checked: getConfig().launchAtLogin,
        click: (item) => {
          updateConfig({ launchAtLogin: item.checked })
          applySettings()
          broadcastSettings()
        }
      },
      { type: 'separator' },
      { label: 'Quit', click: () => app.quit() }
    ])
  )
}

function registerIpc(): void {
  ipcMain.on('avatar:ignore-mouse', (_e, ignore: boolean) => {
    avatarWin?.setIgnoreMouseEvents(ignore, { forward: true })
  })
  ipcMain.on('avatar:drag-start', () => {
    stopFlight() // catch him mid-air
    if (!avatarWin) return
    const [x, y] = avatarWin.getPosition()
    dragStart = { x, y }
  })
  ipcMain.on('avatar:drag', (_e, dx: number, dy: number) => {
    if (!avatarWin || !dragStart) return
    moveAvatar(dragStart.x + dx, dragStart.y + dy)
    if (chatWin?.isVisible()) placeChat()
    if (webWin?.isVisible()) placeNextToAvatar(webWin, WEB_SIZE)
  })
  ipcMain.on('avatar:drag-end', () => {
    dragStart = null
    if (avatarWin) savePosition(...(avatarWin.getPosition() as [number, number]))
  })
  ipcMain.on('avatar:context-menu', () => tray?.popUpContextMenu())
  ipcMain.on('avatar:throw', (_e, vx: number, vy: number) => throwAvatar(vx, vy))

  ipcMain.handle('stats:get', () => getStats())
  ipcMain.handle('stats:track', (_e, ev: StatEvent) => {
    const r = track(ev)
    chatWin?.webContents.send('stats:changed', r.stats)
    return r
  })
  ipcMain.handle('pomodoro:get', () => pomodoroState())
  ipcMain.on('pomodoro:action', (_e, action: 'start' | 'stop' | 'skip') => {
    if (action === 'start') startPomodoro()
    else if (action === 'stop') stopPomodoro()
    else skipPomodoroPhase()
  })

  ipcMain.on('chat:toggle', () => toggleChat())
  ipcMain.on('chat:open', (_e, settings?: boolean) => (settings ? showChat(true) : openConversation()))
  ipcMain.on('chat:close', () => chatWin?.hide())
  ipcMain.handle('chat:history', () => getLines())
  ipcMain.handle('chat:clear', () => clearHistory())
  ipcMain.on('chat:send', (e, id: string, text: string) => {
    const target = e.sender
    const emit = (ev: StreamEvent) => {
      if (!target.isDestroyed()) target.send('chat:event', ev)
      if (ev.type !== 'text') {
        avatarWin?.webContents.send('avatar:busy', false)
        avatarWin?.webContents.send('avatar:mood', ev.type === 'done' && !ev.note ? 'cheers' : ev.type === 'error' ? 'oops' : 'calm')
      }
    }
    avatarWin?.webContents.send('avatar:busy', true)
    void send(id, text, emit)
  })
  ipcMain.on('chat:abort', (_e, id: string) => abort(id))

  ipcMain.handle('settings:get', () => publicSettings())
  ipcMain.handle('settings:set', (_e, patch: SettingsPatch) => {
    const s = updateConfig(patch)
    applySettings()
    broadcastSettings()
    return s
  })

  ipcMain.handle('sprite:pick', async () => {
    const r = await dialog.showOpenDialog(chatWin ?? avatarWin!, {
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'gif', 'webp', 'apng', 'svg'] }]
    })
    return r.canceled ? null : r.filePaths[0]
  })
  ipcMain.handle('sprite:load', (): SpriteImages => {
    const c = getConfig()
    return { idle: toDataUrl(c.spriteIdle), hover: toDataUrl(c.spriteHover) }
  })
  ipcMain.on('app:quit', () => app.quit())
  ipcMain.handle('app:launched-at-login', () => launchedAtLogin)
}

function toDataUrl(p: string): string | null {
  if (!p || !existsSync(p)) return null
  const mime: Record<string, string> = {
    '.png': 'image/png', '.apng': 'image/apng', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml'
  }
  const type = mime[extname(p).toLowerCase()] ?? 'image/png'
  return `data:${type};base64,${readFileSync(p).toString('base64')}`
}

app.whenReady().then(() => {
  // no default menu: its Ctrl+= / Ctrl+- zoom shortcuts would resize the avatar's page
  Menu.setApplicationMenu(null)
  loadEnv()
  loadHistory()
  registerIpc()
  registerCaptureIpc()
  onPomodoro(onPomodoroChange)
  createAvatarWindow()
  createChatWindow()
  if (useWeb()) createWebWindow() // load claude.ai in the background so the first click is instant
  createTray()
  applySettings()
})

app.on('before-quit', () => (quitting = true))
app.on('will-quit', () => globalShortcut.unregisterAll())

// Widget app: keep running in the tray even with no visible windows.
app.on('window-all-closed', () => {})
