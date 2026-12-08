import { useEffect, useRef, useState } from 'react'

/** Full-screen overlay over a frozen screenshot: drag a rectangle, click for the whole screen, Esc to cancel. */
export default function CaptureApp() {
  const [img, setImg] = useState<string | null>(null)
  const [sel, setSel] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const dragging = useRef(false)

  useEffect(() => {
    const off = window.api.onCaptureImage(setImg)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && window.api.captureDone(null)
    window.addEventListener('keydown', onKey)
    return () => {
      off()
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const rect = sel && {
    x: Math.min(sel.x0, sel.x1),
    y: Math.min(sel.y0, sel.y1),
    width: Math.abs(sel.x1 - sel.x0),
    height: Math.abs(sel.y1 - sel.y0)
  }

  return (
    <div
      className="fixed inset-0 select-none"
      onPointerDown={(e) => {
        if (e.button !== 0) return window.api.captureDone(null)
        ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
        dragging.current = true
        setSel({ x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY })
      }}
      onPointerMove={(e) => dragging.current && setSel((s) => s && { ...s, x1: e.clientX, y1: e.clientY })}
      onPointerUp={() => {
        dragging.current = false
        if (!rect) return
        // a simple click (no drag) captures the whole screen
        if (rect.width < 6 || rect.height < 6) window.api.captureDone({ x: 0, y: 0, width: innerWidth, height: innerHeight })
        else window.api.captureDone(rect)
      }}
    >
      {img && <img src={img} draggable={false} className="pointer-events-none absolute inset-0 h-full w-full" alt="" />}
      {rect && rect.width > 0 ? (
        <div
          className="pointer-events-none absolute rounded-sm border-2 border-white"
          style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height, boxShadow: '0 0 0 9999px rgba(0,0,0,0.45)' }}
        >
          <span className="absolute -top-6 left-0 rounded bg-black/70 px-1.5 py-0.5 text-[11px] text-white">
            {Math.round(rect.width)} × {Math.round(rect.height)}
          </span>
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-0 bg-black/35" />
      )}
      <div className="pointer-events-none absolute left-1/2 top-5 -translate-x-1/2 rounded-full bg-white/95 px-4 py-2 text-sm font-medium text-slate-800 shadow-xl">
        📸 Glisse pour choisir une zone · clic = tout l'écran · Échap = annuler
      </div>
    </div>
  )
}
