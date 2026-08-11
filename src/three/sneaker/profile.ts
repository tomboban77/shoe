/**
 * The "last" — the underlying form every part of the shoe is built on.
 *
 * Everything lives in a unit space where the shoe is 1.0 long. Real size 9 is
 * 268 mm, so 1 unit = 268 mm and 1 mm = 0.00373 units. Every number below was
 * set from a real measurement rather than by eye:
 *
 *   34 mm heel stack -> 0.127     22 mm forefoot stack -> 0.082
 *   77 mm collar height -> 0.287  13 mm toe spring -> 0.048
 *
 *   p = 0 -> heel, p = 1 -> toe
 *   x = p - 0.5   (length)
 *   y = up
 *   z = width, negative = medial (arch side), positive = lateral (pinky side)
 *
 * Because every component samples these same functions, the outsole, midsole,
 * upper, overlays and side flash all agree on the silhouette — that shared form
 * is what stops a procedural shoe reading as a pile of primitives.
 */

/** Catmull-Rom through control points, clamped at the ends. */
export function spline(points: readonly (readonly [number, number])[]) {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const n = xs.length

  return (x: number): number => {
    if (x <= xs[0]) return ys[0]
    if (x >= xs[n - 1]) return ys[n - 1]

    let i = 0
    while (i < n - 2 && x > xs[i + 1]) i++

    const t = (x - xs[i]) / (xs[i + 1] - xs[i])
    const p0 = ys[Math.max(0, i - 1)]
    const p1 = ys[i]
    const p2 = ys[i + 1]
    const p3 = ys[Math.min(n - 1, i + 2)]
    const t2 = t * t
    const t3 = t2 * t

    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    )
  }
}

/**
 * Lateral half-width of the footprint. Narrow at the arch, widest at the ball.
 * Both ends round off hard rather than tapering — a slow taper is what gives a
 * procedural shoe that canoe-prow look.
 */
export const halfWidth = spline([
  [0.0, 0.0],
  [0.004, 0.054],
  [0.014, 0.09],
  [0.035, 0.117],
  [0.075, 0.134],
  [0.14, 0.142],
  [0.22, 0.14],
  [0.31, 0.133],
  [0.4, 0.129],
  [0.49, 0.138],
  [0.58, 0.155],
  [0.67, 0.169],
  [0.75, 0.177],
  [0.82, 0.176],
  [0.88, 0.166],
  [0.93, 0.148],
  [0.965, 0.119],
  [0.988, 0.068],
  [1.0, 0.0],
])

/** The medial side is straighter through the arch and fuller at the big toe. */
export const medialScale = spline([
  [0.0, 1.0],
  [0.22, 0.975],
  [0.4, 0.885],
  [0.58, 0.95],
  [0.76, 1.025],
  [0.9, 1.0],
  [1.0, 1.0],
])

/** Underside of the outsole — heel bevel at the back, 13 mm toe spring. */
export const groundY = spline([
  [0.0, 0.05],
  [0.03, 0.018],
  [0.07, 0.003],
  [0.14, 0.0],
  [0.66, 0.0],
  [0.78, 0.004],
  [0.87, 0.014],
  [0.94, 0.028],
  [1.0, 0.048],
])

/** Rubber outsole / foam midsole boundary — 4 mm of rubber, 6 mm at the heel. */
export const outsoleTopY = spline([
  [0.0, 0.072],
  [0.06, 0.026],
  [0.15, 0.017],
  [0.4, 0.014],
  [0.7, 0.015],
  [0.86, 0.029],
  [0.94, 0.043],
  [1.0, 0.062],
])

/** Top of the foam. 34 mm at the heel falling to 22 mm — a 12 mm drop. */
export const midsoleTopY = spline([
  [0.0, 0.154],
  [0.06, 0.132],
  [0.16, 0.121],
  [0.32, 0.106],
  [0.48, 0.095],
  [0.64, 0.087],
  [0.76, 0.085],
  [0.86, 0.092],
  [0.94, 0.106],
  [1.0, 0.121],
])

/**
 * Height of the upper above the foam.
 *
 * A real shoe measures about 2.8 lengths to its collar height, not 3.5 — get
 * this curve too low and the upper flattens into a deck sitting on a hull, no
 * matter how correct the stack heights underneath are. Collar peaks at 103 mm
 * off the ground; the toe box holds 57 mm out to 82% before dropping away.
 */
export const upperHeight = spline([
  [0.0, 0.195],
  [0.05, 0.225],
  [0.13, 0.234],
  [0.25, 0.222],
  [0.4, 0.203],
  [0.55, 0.18],
  [0.7, 0.152],
  [0.82, 0.118],
  [0.9, 0.082],
  [0.96, 0.038],
  [1.0, 0.01],
])

/** Upper is inset from the widest point of the foam. */
export const upperWidthK = spline([
  [0.0, 0.86],
  [0.15, 0.9],
  [0.4, 0.925],
  [0.7, 0.93],
  [0.9, 0.9],
  [1.0, 0.78],
])

/**
 * Half-angle of the topline opening, as a fraction of a quarter turn.
 * 0 = closed over the top, 1 = cut all the way down to the foam.
 * This single curve carves the ankle collar *and* the lace throat.
 */
export const openFrac = spline([
  [0.0, 0.0],
  [0.028, 0.17],
  [0.075, 0.46],
  [0.13, 0.615],
  [0.2, 0.66],
  [0.3, 0.635],
  [0.4, 0.572],
  [0.5, 0.492],
  [0.59, 0.382],
  [0.66, 0.232],
  [0.72, 0.076],
  [0.762, 0.0],
  [1.0, 0.0],
])

/** Superellipse exponent — boxy through the heel, rounder at the toe. */
export const roundExp = spline([
  [0.0, 2.1],
  [0.3, 2.3],
  [0.6, 2.35],
  [0.85, 2.05],
  [1.0, 1.8],
])

/** Radius of the padded collar rolled around the topline — 7 mm at the ankle. */
export const collarRadius = spline([
  [0.0, 0.018],
  [0.12, 0.026],
  [0.26, 0.022],
  [0.45, 0.014],
  [0.62, 0.01],
  [0.78, 0.007],
  [1.0, 0.005],
])

export const HALF_PI = Math.PI / 2

/** Angular half-width of the opening at station p, in radians. */
export function openAngle(p: number): number {
  return openFrac(p) * HALF_PI
}

export interface Vec3 {
  x: number
  y: number
  z: number
}

/**
 * A point on the upper.
 * @param p    0 = heel, 1 = toe
 * @param theta 0 = medial foam edge, PI/2 = top centre, PI = lateral foam edge
 * @param off  displacement along the surface normal (for overlays / inner shell)
 */
export function upperPoint(p: number, theta: number, off = 0): Vec3 {
  const n = roundExp(p)
  const e = 2 / n
  const c = Math.cos(theta)
  const s = Math.sin(theta)

  const zUnit = -Math.sign(c || 1) * Math.pow(Math.abs(c), e)
  const yUnit = Math.pow(Math.abs(s), e)

  const wBase = halfWidth(p) * upperWidthK(p)
  const w = zUnit < 0 ? wBase * medialScale(p) : wBase
  const h = upperHeight(p)
  // Sink the hem a touch into the foam so the two surfaces never show daylight.
  const base = midsoleTopY(p) - 0.018

  let z = zUnit * w
  let y = base + h * yUnit

  if (off !== 0) {
    const nrm = upperNormal(p, theta)
    z += nrm.z * off
    y += nrm.y * off
  }

  return { x: p - 0.5, y, z }
}

/** Outward normal of the cross-section, in the YZ plane. */
export function upperNormal(p: number, theta: number): { y: number; z: number } {
  const n = roundExp(p)
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const e = 2 / n

  const zUnit = -Math.sign(c || 1) * Math.pow(Math.abs(c), e)
  const yUnit = Math.pow(Math.abs(s), e)

  const wBase = halfWidth(p) * upperWidthK(p)
  const w = Math.max(1e-4, zUnit < 0 ? wBase * medialScale(p) : wBase)
  const h = Math.max(1e-4, upperHeight(p))

  // Gradient of the implicit superellipse |z/w|^n + |y/h|^n = 1
  const gz = (Math.sign(zUnit || 1) * n * Math.pow(Math.abs(zUnit), n - 1)) / w
  const gy = (n * Math.pow(Math.abs(yUnit), n - 1)) / h
  const len = Math.hypot(gz, gy) || 1

  return { y: gy / len, z: gz / len }
}

/**
 * Point on the topline rim.
 * @param side -1 = medial branch, +1 = lateral branch
 */
export function riml(p: number, side: number, off = 0): Vec3 {
  return upperPoint(p, HALF_PI + side * openAngle(p), off)
}

/** Where the topline closes at the front of the throat. */
export const THROAT_END = 0.762

/* ------------------------------------------------------------------ *
 * side bars
 *
 * Three tapered bars raking back as they climb from the foam line to just
 * under the lace row. Legible from any angle, which a single blade was not.
 * Adjust these three constants and the 3D panels, the blueprint and every
 * collection card follow — they all read from here.
 * ------------------------------------------------------------------ */

export const BAR_BASE = [0.392, 0.472, 0.552]

/** How far back each bar rakes over its climb. */
const BAR_RAKE = 0.086

/** Bar width in p-units — 15 mm at the foam, narrowing slightly as it rises. */
const BAR_WIDTH = 0.056

/**
 * @param k    which bar, 0..2
 * @param s    0 = at the foam, 1 = just under the lace row
 * @param v    0..1 across the bar
 * @param side +1 lateral, -1 medial
 */
export function barPoint(k: number, s: number, v: number, side: number): { p: number; theta: number } {
  const centre = BAR_BASE[k] - BAR_RAKE * s
  const low = 0.958 * Math.PI
  const high = HALF_PI + openAngle(centre) + 0.062
  const theta = low + (high - low) * s
  const p = centre + (v - 0.5) * BAR_WIDTH * (1 - 0.15 * s)

  return { p, theta: side > 0 ? theta : Math.PI - theta }
}
