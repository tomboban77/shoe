/**
 * One mutable pose object shared between the DOM scroll layer and the render
 * loop. ScrollTrigger writes raw targets here; the renderer critically damps
 * toward them every frame. Nothing about the shoe's motion goes through React
 * state, so scrolling never triggers a re-render.
 */
export interface Pose {
  /** Horizontal placement as a fraction of the half-viewport, so framing is aspect-independent. */
  x: number
  y: number
  z: number
  rx: number
  ry: number
  rz: number
  scale: number
  /** 0 = assembled, 1 = layers separated for the anatomy view. */
  explode: number
  /** Radians per second of idle turntable, folded into `ry` each frame. */
  spin: number
  /** Strength of the light disc under the shoe. */
  glow: number
  /** Master opacity hook, reserved for the hand-off to the footer. */
  fade: number
}

export const target: Pose = {
  x: 0.3,
  y: -0.04,
  z: 0,
  rx: -0.03,
  ry: -0.62,
  rz: 0.1,
  scale: 1,
  explode: 0,
  spin: 0.05,
  glow: 1,
  fade: 1,
}

/** Normalised pointer, -1..1, for the parallax the shoe leans into. */
export const pointer = { x: 0, y: 0 }
