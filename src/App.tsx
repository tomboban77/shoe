import { useCallback, useEffect, useMemo, useState } from 'react'
import { Stage } from './three/Stage'
import { Nav } from './components/Nav'
import { Cursor } from './components/Cursor'
import { Overlays } from './components/Overlays'
import { Preloader } from './components/Preloader'
import { Hero } from './sections/Hero'
import { Manifesto } from './sections/Manifesto'
import { Anatomy } from './sections/Anatomy'
import { Studio } from './sections/Studio'
import { Tech } from './sections/Tech'
import { Craft } from './sections/Craft'
import { Collection } from './sections/Collection'
import { Voices } from './sections/Voices'
import { Order } from './sections/Order'
import { COLORWAYS } from './data/colorways'
import { initScroll } from './lib/scroll'

function rgbOf(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16)
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [booted, setBooted] = useState(false)
  const [bake, setBake] = useState(0)

  const [cwIndex, setCwIndex] = useState(0)
  const [explode, setExplode] = useState(0)
  const [hotspot, setHotspot] = useState(-1)
  const [anatomy, setAnatomy] = useState(0)
  const [navShift, setNavShift] = useState(false)
  const [section, setSection] = useState('hero')

  const colorway = COLORWAYS[cwIndex]

  /* Palette follows the shoe. Picking a colourway retints the whole page. */
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--accent', colorway.accent)
    root.style.setProperty('--accent-rgb', rgbOf(colorway.accent))
  }, [colorway])

  useEffect(() => {
    document.body.classList.toggle('is-locked', !booted)
  }, [booted])

  /* Wire the scroll choreography only once the layout is final. */
  useEffect(() => {
    if (!booted) return
    let dispose: (() => void) | undefined
    const id = requestAnimationFrame(() => {
      dispose = initScroll({
        onHotspot: setHotspot,
        onExplode: setExplode,
        onAnatomy: setAnatomy,
        onNavShift: setNavShift,
        onSection: setSection,
      })
    })
    return () => {
      cancelAnimationFrame(id)
      dispose?.()
    }
  }, [booted])

  const onReady = useCallback(() => setReady(true), [])
  const onDone = useCallback(() => setBooted(true), [])
  // Throttle to whole percent — the bake yields far more often than the DOM
  // needs to hear about it.
  const onBakeProgress = useCallback(
    (v: number) => setBake((prev) => (Math.abs(v - prev) > 0.01 || v === 1 ? v : prev)),
    [],
  )

  const showHotspots = useMemo(() => section === 'anatomy', [section])

  return (
    <>
      <Overlays />

      <Stage
        colorway={colorway}
        explode={explode}
        hotspot={hotspot}
        showHotspots={showHotspots}
        booted={booted}
        onReady={onReady}
        onBakeProgress={onBakeProgress}
      />

      <Nav shifted={navShift} section={section} />

      <main className={`page ${booted ? 'is-booted' : ''}`}>
        <Hero />
        <Manifesto />
        <Anatomy active={hotspot} progress={anatomy} />
        <Studio colorway={colorway} index={cwIndex} onPick={setCwIndex} />
        <Tech />
        <Craft />
        <Collection />
        <Voices />
        <Order colorway={colorway} />
      </main>

      <Cursor />

      {!booted && <Preloader ready={ready && bake >= 1} progress={bake} onDone={onDone} />}
    </>
  )
}
