import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { target, type Pose } from '../three/pose'

gsap.registerPlugin(ScrollTrigger)

export const REDUCED =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Every section owns a pose. Entering it assigns the pose outright; the render
 * loop damps into it. No tweens run against the shoe transform, so scrubbing
 * fast never leaves the choreography half-finished.
 */
/**
 * Scale is per-section, not global. The hero can carry a shoe at 60% of the
 * viewport because its copy sits above and below; a two-column text section
 * cannot, and sizing them all the same is what put the shoe through the
 * headlines. Text sections run 0.7–0.8 so the reserved copy column stays clear.
 */
const SCENES: Record<string, Partial<Pose>> = {
  hero: { x: 0.3, y: -0.04, z: 0, rx: -0.03, ry: -0.62, rz: 0.09, scale: 1, spin: 0.05, glow: 0.9 },
  manifesto: { x: -0.42, y: 0, z: 0, rx: 0.02, ry: -3.14, rz: 0, scale: 0.68, spin: 0.014, glow: 0.3 },
  anatomy: { x: 0.14, y: 0.03, z: 0.3, rx: 0, ry: -0.35, rz: 0, scale: 0.74, spin: 0, glow: 0.45 },
  studio: { x: 0.38, y: 0, z: 0, rx: -0.07, ry: -7.0, rz: 0.09, scale: 0.72, spin: 0.045, glow: 0.8 },
  tech: { x: -0.42, y: 0.01, z: 0, rx: 0.55, ry: -8.7, rz: -0.14, scale: 0.66, spin: 0.1, glow: 0.4 },
  craft: { x: -0.42, y: 0, z: 0, rx: 0.02, ry: -9.42, rz: 0, scale: 0.68, spin: 0.012, glow: 0 },
  collection: { x: 0.58, y: 0.6, z: 0, rx: 0.22, ry: -11.0, rz: 0.28, scale: 0.4, spin: 0.32, glow: 0.3 },
  voices: { x: -0.58, y: -0.52, z: 0, rx: -0.22, ry: -13.4, rz: -0.24, scale: 0.38, spin: 0.24, glow: 0.3 },
  order: { x: 0, y: 0.4, z: 0.3, rx: 0.1, ry: -19.5, rz: 0.06, scale: 0.72, spin: 0.06, glow: 1 },
}

export interface ScrollHandlers {
  onHotspot: (index: number) => void
  onExplode: (value: number) => void
  onAnatomy: (progress: number) => void
  onNavShift: (scrolled: boolean) => void
  onSection: (id: string) => void
}

export function initScroll(handlers: ScrollHandlers): () => void {
  const kill: Array<() => void> = []

  /* ---- smooth scroll ------------------------------------------------ */
  let lenis: Lenis | null = null
  if (!REDUCED) {
    lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.6,
    })
    const raf = (time: number) => lenis!.raf(time * 1000)
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    kill.push(() => {
      gsap.ticker.remove(raf)
      lenis!.destroy()
    })
  }

  /* ---- per-section poses -------------------------------------------- */
  for (const [id, pose] of Object.entries(SCENES)) {
    const el = document.getElementById(id)
    if (!el) continue
    const apply = () => {
      Object.assign(target, pose)
      handlers.onSection(id)
    }
    ScrollTrigger.create({
      trigger: el,
      start: 'top 60%',
      end: 'bottom 40%',
      onEnter: apply,
      onEnterBack: apply,
    })
  }

  /* ---- anatomy: one scrubbed turn, taken apart and put back --------- */
  const anatomy = document.getElementById('anatomy')
  if (anatomy) {
    let lastSpot = -1
    ScrollTrigger.create({
      trigger: anatomy,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress
        target.ry = -0.35 - p * Math.PI * 2
        target.rx = Math.sin(p * Math.PI) * 0.26
        target.explode = gsap.utils.clamp(0, 1, (p - 0.3) / 0.22) * (1 - gsap.utils.clamp(0, 1, (p - 0.68) / 0.2))

        handlers.onExplode(target.explode)
        handlers.onAnatomy(p)

        const spot = gsap.utils.clamp(0, 5, Math.floor((p - 0.04) / 0.155))
        if (spot !== lastSpot) {
          lastSpot = spot
          handlers.onHotspot(spot)
        }
      },
    })
  }

  /* ---- collection: vertical scroll becomes a horizontal rail -------- */
  const rail = document.querySelector<HTMLElement>('#collection .rail__track')
  const collection = document.getElementById('collection')
  if (rail && collection) {
    const distance = () => Math.max(0, rail.scrollWidth - window.innerWidth + 64)
    let span = distance()
    const resize = () => {
      span = distance()
    }
    window.addEventListener('resize', resize)
    kill.push(() => window.removeEventListener('resize', resize))

    ScrollTrigger.create({
      trigger: collection,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
      onUpdate: (self) => {
        rail.style.transform = `translate3d(${-self.progress * span}px,0,0)`
      },
    })
  }

  /* ---- hero: type drifts up and out as the shoe takes over ---------- */
  const hero = document.getElementById('hero')
  if (hero && !REDUCED) {
    gsap.to('.hero__type', {
      yPercent: -34,
      opacity: 0,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.4 },
    })
    gsap.to('.hero__foot', {
      yPercent: -18,
      opacity: 0,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: '60% top', scrub: 0.4 },
    })
    gsap.to('.hero__aside', {
      yPercent: -70,
      opacity: 0,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.4 },
    })
  }

  /* ---- generic reveals ---------------------------------------------- */
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 90%',
    once: true,
    onEnter: (els) => els.forEach((el) => el.classList.add('is-in')),
  })

  /* ---- counters ------------------------------------------------------ */
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const to = parseFloat(el.dataset.count!)
    const dp = parseInt(el.dataset.decimals ?? '0', 10)
    const box = { v: 0 }
    ScrollTrigger.create({
      trigger: el,
      // Fire as soon as the figure clears the fold — at 88% a number sitting at
      // the bottom of the screen still reads 0.
      start: 'top bottom-=40',
      once: true,
      onEnter: () => {
        gsap.to(box, {
          v: to,
          duration: 1.9,
          ease: 'power3.out',
          onUpdate: () => {
            el.textContent = box.v.toLocaleString('en-US', {
              minimumFractionDigits: dp,
              maximumFractionDigits: dp,
            })
          },
        })
      },
    })
  })

  /* ---- nav ------------------------------------------------------------ */
  ScrollTrigger.create({
    start: 'top -80',
    end: 99999,
    onToggle: (self) => handlers.onNavShift(self.isActive),
  })

  ScrollTrigger.refresh()

  kill.push(() => {
    ScrollTrigger.getAll().forEach((t) => t.kill())
  })

  return () => kill.forEach((fn) => fn())
}

export function scrollTo(hash: string) {
  const el = document.querySelector(hash)
  if (el) el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' })
}
