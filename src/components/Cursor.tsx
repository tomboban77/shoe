import { useEffect, useRef } from 'react'
import { pointer } from '../three/pose'

/**
 * One pointer listener feeds both the DOM cursor and the shoe's parallax lean.
 * The ring trails the dot on a spring; hovering anything with `data-cursor`
 * swaps in that element's label.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return

    const state = { mx: innerWidth / 2, my: innerHeight / 2, rx: innerWidth / 2, ry: innerHeight / 2 }
    let raf = 0

    const move = (e: PointerEvent) => {
      state.mx = e.clientX
      state.my = e.clientY
      pointer.x = (e.clientX / innerWidth) * 2 - 1
      pointer.y = (e.clientY / innerHeight) * 2 - 1
    }

    const over = (e: PointerEvent) => {
      const hit = (e.target as HTMLElement)?.closest?.('[data-cursor]') as HTMLElement | null
      const root = ring.current
      if (!root || !label.current) return
      if (hit) {
        root.dataset.mode = hit.dataset.cursor || 'grow'
        label.current.textContent = hit.dataset.cursorLabel ?? ''
      } else {
        root.dataset.mode = ''
        label.current.textContent = ''
      }
    }

    const tick = () => {
      state.rx += (state.mx - state.rx) * 0.16
      state.ry += (state.my - state.ry) * 0.16
      if (dot.current) dot.current.style.transform = `translate3d(${state.mx}px, ${state.my}px, 0)`
      if (ring.current) ring.current.style.transform = `translate3d(${state.rx}px, ${state.ry}px, 0)`
      raf = requestAnimationFrame(tick)
    }

    const leave = () => {
      pointer.x = 0
      pointer.y = 0
    }

    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerover', over, { passive: true })
    window.addEventListener('pointerout', leave)
    document.documentElement.classList.add('has-cursor')
    raf = requestAnimationFrame(tick)

    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', over)
      window.removeEventListener('pointerout', leave)
      document.documentElement.classList.remove('has-cursor')
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <>
      <div className="cur cur--dot" ref={dot} aria-hidden="true" />
      <div className="cur cur--ring" ref={ring} aria-hidden="true">
        <span className="cur__label" ref={label} />
      </div>
    </>
  )
}
