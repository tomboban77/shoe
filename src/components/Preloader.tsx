import { useEffect, useRef, useState } from 'react'
import { SILHOUETTE } from '../lib/blueprint'

/**
 * Holds the page until the first frame is on the GPU. The counter is eased
 * rather than linear so it never sits at 99 waiting — it paces itself toward
 * whatever is actually loaded and only closes the gap once the stage reports in.
 */
export function Preloader({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const [pct, setPct] = useState(0)
  const [out, setOut] = useState(false)
  const readyRef = useRef(ready)
  readyRef.current = ready

  useEffect(() => {
    let raf = 0
    let value = 0
    const started = performance.now()

    const tick = () => {
      const elapsed = performance.now() - started
      // Creep toward 92 on a curve, then sprint the last stretch once ready.
      const ceiling = readyRef.current && elapsed > 900 ? 100 : 92
      value += (ceiling - value) * (readyRef.current ? 0.09 : 0.022)
      setPct(Math.min(100, Math.round(value)))

      if (value > 99.4) {
        setPct(100)
        setTimeout(() => setOut(true), 260)
        setTimeout(onDone, 1320)
        return
      }
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [onDone])

  return (
    <div className={`preload ${out ? 'is-out' : ''}`}>
      <div className="preload__inner">
        <svg className="preload__art" viewBox="0 0 100 46" aria-hidden="true">
          <path
            d={SILHOUETTE}
            fill="none"
            stroke="currentColor"
            strokeWidth="0.4"
            pathLength={1}
            style={{ strokeDasharray: 1, strokeDashoffset: 1 - pct / 100 }}
          />
        </svg>

        <div className="preload__row">
          <span className="preload__mark">KINETIK</span>
          <span className="preload__pct">
            {String(pct).padStart(3, '0')}
            <em>%</em>
          </span>
        </div>

        <div className="preload__bar">
          <i style={{ transform: `scaleX(${pct / 100})` }} />
        </div>

        <p className="preload__note">Generating AXIOM-9 · 12 components · one parametric last</p>
      </div>
      <div className="preload__wipe" />
    </div>
  )
}
