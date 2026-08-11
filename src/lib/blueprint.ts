/**
 * Technical line art derived from the exact same last the 3D model is built on.
 * Because both come from `profile.ts`, the drawings on the page and the shoe on
 * the stage are literally the same object described two ways.
 *
 * viewBox: 0 0 100 46  (1 shoe length = 100 units, y flipped)
 */
import {
  BAR_BASE,
  HALF_PI,
  THROAT_END,
  barPoint,
  groundY,
  midsoleTopY,
  openAngle,
  outsoleTopY,
  upperHeight,
  upperPoint,
} from '../three/sneaker/profile'

const X = (p: number) => (p * 100).toFixed(2)
const Y = (y: number) => (46 - y * 100).toFixed(2)

const topOfUpper = (p: number) => midsoleTopY(p) - 0.022 + upperHeight(p)

function polyline(from: number, to: number, y: (p: number) => number, steps = 90) {
  const out: string[] = []
  for (let i = 0; i <= steps; i++) {
    const p = from + ((to - from) * i) / steps
    out.push(`${X(p)},${Y(y(p))}`)
  }
  return out
}

/** Full outer silhouette, ground line round to the heel. */
export const SILHOUETTE = `M ${polyline(0, 1, groundY).join(' L ')} L ${polyline(1, 0, topOfUpper)
  .join(' L ')} Z`

/** Where rubber gives way to foam. */
export const OUTSOLE_LINE = `M ${polyline(0.01, 0.99, outsoleTopY).join(' L ')}`

/** Where foam gives way to knit. */
export const MIDSOLE_LINE = `M ${polyline(0.01, 0.99, midsoleTopY).join(' L ')}`

/** The topline — collar opening through to the closed throat. */
export const TOPLINE = `M ${polyline(
  0.012,
  THROAT_END,
  (p) => upperPoint(p, HALF_PI + openAngle(p)).y,
).join(' L ')}`

/**
 * The three side bars as closed, fillable outlines — one edge up, the other
 * back down. Same `barPoint` the 3D panels are swept from, so the drawing and
 * the shoe cannot drift apart.
 */
export const BAR_PATHS = BAR_BASE.map((_, k) => {
  const STEPS = 26
  const edge = (v: number, reverse: boolean) => {
    const pts: string[] = []
    for (let i = 0; i <= STEPS; i++) {
      const s = reverse ? 1 - i / STEPS : i / STEPS
      const { p, theta } = barPoint(k, s, v, 1)
      pts.push(`${X(p)},${Y(upperPoint(p, theta, 0.008).y)}`)
    }
    return pts
  }
  return `M ${edge(0, false).join(' L ')} L ${edge(1, true).join(' L ')} Z`
})

/** Vertical measure ticks for the blueprint annotations. */
export const STACK_MARKS = [
  { p: 0.06, label: '34' },
  { p: 0.5, label: '26' },
  { p: 0.82, label: '22' },
].map((m) => ({
  ...m,
  x: X(m.p),
  y0: Y(groundY(m.p)),
  y1: Y(midsoleTopY(m.p)),
}))
