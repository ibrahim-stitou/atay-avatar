import { BrowserWindow, clipboard, ClipboardItem, desktopCapturer, ipcMain, screen } from 'electron'

/**
 * Region screenshot: freeze the screen under the cursor, let the user drag a rectangle
 * on a full-screen overlay (renderer route #capture), then copy the crop to the clipboard.
 * The image never leaves the PC here: it only goes to the clipboard.
 */

type Rect = { x: number; y: number; width: number; height: number }
let pending: ((r: Rect | null) => void) | null = null
let busy = false

export function registerCaptureIpc(): void {
  ipcMain.on('capture:done', (_e, r: Rect | null) => {
    const done = pending
    pending = null
    done?.(r)
  })
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function captureRegion(opts: {
  hide: (BrowserWindow | null)[]
  create: (bounds: Rect) => BrowserWindow
}): Promise<boolean> {
  if (busy) return false
  busy = true
  const hidden = opts.hide.filter((w): w is BrowserWindow => Boolean(w && !w.isDestroyed() && w.isVisible()))
  let overlay: BrowserWindow | null = null
  try {
    const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint())
    hidden.forEach((w) => w.hide())
    await wait(220) // let the windows disappear before the shot

    const size = { width: Math.round(d.size.width * d.scaleFactor), height: Math.round(d.size.height * d.scaleFactor) }
    const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: size })
    const src = sources.find((s) => s.display_id === String(d.id)) ?? sources[0]
    if (!src || src.thumbnail.isEmpty()) return false
    const shot = src.thumbnail

    overlay = opts.create(d.bounds)
    const picked = new Promise<Rect | null>((resolve) => {
      pending = resolve
      overlay!.on('closed', () => resolve(null))
    })
    overlay.webContents.once('did-finish-load', () => {
      overlay?.webContents.send('capture:image', `data:image/jpeg;base64,${shot.toJPEG(88).toString('base64')}`)
      overlay?.show()
      overlay?.focus()
    })
    const r = await picked
    if (!r || r.width < 2 || r.height < 2) return false

    const k = shot.getSize().width / d.bounds.width
    const crop = shot.crop({
      x: Math.round(r.x * k),
      y: Math.round(r.y * k),
      width: Math.round(r.width * k),
      height: Math.round(r.height * k)
    })
    const png = crop.toPNG()
    await clipboard.write([new ClipboardItem({ 'image/png': new Blob([new Uint8Array(png)], { type: 'image/png' }) })])
    return true
  } finally {
    pending = null
    if (overlay && !overlay.isDestroyed()) overlay.destroy()
    hidden.forEach((w) => !w.isDestroyed() && w.showInactive())
    busy = false
  }
}
