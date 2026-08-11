/** Shared value noise. Used for both the material height fields and the
    geometric imperfection on the upper. */

export function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

export function valueNoise(x: number, y: number) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi)
  const b = hash(xi + 1, yi)
  const c = hash(xi, yi + 1)
  const d = hash(xi + 1, yi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

export function fbm(x: number, y: number, octaves = 4) {
  let sum = 0
  let amp = 0.5
  let f = 1
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x * f, y * f) * amp
    f *= 2.03
    amp *= 0.5
  }
  return sum
}

/**
 * Displacement laid over the upper, in shoe units.
 *
 * A mathematically exact surface is the loudest CG tell there is — real uppers
 * crease across the flex point, go slack between lace stations, and are never
 * quite the same on both sides. Amplitudes here are sub-millimetre; they do
 * nothing to the silhouette and everything to how light travels across it.
 */
export function upperWrinkle(p: number, theta: number): number {
  const t = theta / Math.PI

  // Flex creases fanning across the forefoot, where the foot actually bends.
  const flexZone =
    Math.exp(-Math.pow((p - 0.72) / 0.115, 2)) * Math.exp(-Math.pow((t - 0.5) / 0.36, 2))
  const creases = Math.sin(p * 44 + (t - 0.5) * 8.5) * 0.0028 * flexZone

  // Slack drawn toward each eyelet along the throat.
  const throat = Math.exp(-Math.pow((p - 0.52) / 0.17, 2))
  const pull = Math.sin(p * 72) * 0.0013 * throat

  // Yarn grain, then a very slow field so the two sides never match.
  const grain = (fbm(p * 27, t * 17, 3) - 0.5) * 0.0024
  const asym = (fbm(p * 4.4 + 11.3, t * 3.1 + 7.7, 2) - 0.5) * 0.0034

  return creases + pull + grain + asym
}
