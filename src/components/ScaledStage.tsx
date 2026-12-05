import { useLayoutEffect, useState, type ReactNode } from 'react'

/**
 * The demo is laid out once on a fixed 16:9 canvas and scaled to fit the
 * window, like a slide. It looks identical on a laptop, a 1080p projector or
 * a 4:3 projector (letterboxed) — only the size changes.
 */
export const CANVAS_W = 1600
export const CANVAS_H = 900

function fitScale() {
  return Math.min(window.innerWidth / CANVAS_W, window.innerHeight / CANVAS_H)
}

export function ScaledStage({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(fitScale)

  useLayoutEffect(() => {
    const onResize = () => setScale(fitScale())
    window.addEventListener('resize', onResize)
    document.addEventListener('fullscreenchange', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      document.removeEventListener('fullscreenchange', onResize)
    }
  }, [])

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden bg-[#dfe4e9]">
      <div style={{ width: CANVAS_W * scale, height: CANVAS_H * scale }} className="relative shrink-0">
        <div
          className="absolute left-0 top-0 overflow-hidden bg-surface"
          style={{ width: CANVAS_W, height: CANVAS_H, transform: `scale(${scale})`, transformOrigin: '0 0' }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
