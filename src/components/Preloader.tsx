import { useEffect, useRef, useState } from 'react'
import { SILHOUETTE } from '../lib/blueprint'

/**
 * Holds the page until the shoe is actually ready. The number is real: it
 * tracks the occlusion bake, which is the slow part. It is still eased toward
 * the target so it reads smoothly rather than lurching between chunk yields.
 */
export function Preloader({
  ready,
  progress,
  onDone,
}: {
  ready: boolean
  progress: number
  onDone: () => void
}) {
  const [pct, setPct] = useState(0)
  const [out, setOut] = useState(false)
  const readyRef = useRef(ready)
  const progressRef = useRef(progress)
  readyRef.current = ready
  progressRef.current = progress

  useEffect(() => {
    let raf = 0
    let value = 0

    const tick = () => {
      // Chase the real bake, holding just short of 100 until the stage is up.
      const ceiling = readyRef.current ? 100 : Math.min(97, progressRef.current * 97)
      value += (ceiling - value) * 0.1
      setPct(Math.min(100, Math.round(value)))

      if (value > 99.4) {
        setPct(100)
        setTimeout(() => setOut(true), 240)
        setTimeout(onDone, 1300)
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

        <p className="preload__note">
          {pct < 99 ? 'Baking occlusion · 13 components' : 'Ready'} · one parametric last
        </p>
      </div>
      <div className="preload__wipe" />
    </div>
  )
}
