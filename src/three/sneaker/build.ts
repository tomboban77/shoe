import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  BAR_BASE,
  HALF_PI,
  THROAT_END,
  barPoint,
  collarRadius,
  halfWidth,
  groundY,
  medialScale,
  midsoleTopY,
  openAngle,
  outsoleTopY,
  riml,
  spline,
  upperPoint,
  upperWidthK,
  type Vec3,
} from './profile'
import { upperWrinkle } from './noise'

/* ------------------------------------------------------------------ *
 * shared helpers
 * ------------------------------------------------------------------ */

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))

/** Bias sampling toward the heel and toe, where the form turns fastest. */
const easeEnds = (u: number) => 0.68 * u + 0.32 * (0.5 - 0.5 * Math.cos(Math.PI * u))

function finish(geo: THREE.BufferGeometry) {
  geo.computeVertexNormals()
  const n = geo.getAttribute('normal') as THREE.BufferAttribute
  const arr = n.array as Float32Array
  // Vertices orphaned by hole-trimming get a zero normal -> NaN. Park them upright.
  for (let i = 0; i < arr.length; i += 3) {
    if (!Number.isFinite(arr[i]) || !Number.isFinite(arr[i + 1]) || !Number.isFinite(arr[i + 2])) {
      arr[i] = 0
      arr[i + 1] = 1
      arr[i + 2] = 0
    }
  }
  n.needsUpdate = true
  geo.computeBoundingSphere()
  return geo
}

export interface SurfacePoint {
  p: number
  theta: number
  off: number
}

type SurfaceMap = (u: number, v: number) => SurfacePoint

/* ------------------------------------------------------------------ *
 * the upper — a trimmed parametric shell
 * ------------------------------------------------------------------ */

/**
 * Sweeps a (u,v) grid across the last and trims anything that falls inside the
 * topline opening. Boundary vertices are snapped exactly onto the rim, so the
 * hole edge comes out clean instead of stair-stepped.
 */
export function buildShell(
  su: number,
  sv: number,
  map: SurfaceMap,
  opts: { trim?: boolean; flip?: boolean; uvScale?: [number, number]; wrinkle?: boolean } = {},
): THREE.BufferGeometry {
  const { trim = false, flip = false, uvScale = [1, 1], wrinkle = false } = opts
  const cols = sv + 1
  const count = (su + 1) * cols

  const positions = new Float32Array(count * 3)
  const uvs = new Float32Array(count * 2)
  const clamped = new Uint8Array(count)

  for (let i = 0; i <= su; i++) {
    for (let j = 0; j <= sv; j++) {
      const u = i / su
      const v = j / sv
      const m = map(u, v)
      let theta = m.theta

      if (trim) {
        const a = openAngle(m.p)
        const d = theta - HALF_PI
        if (Math.abs(d) < a) {
          theta = HALF_PI + (d < 0 ? -a : a)
          clamped[i * cols + j] = 1
        }
      }

      const pt = upperPoint(m.p, theta, m.off + (wrinkle ? upperWrinkle(m.p, theta) : 0))
      const k = (i * cols + j) * 3
      positions[k] = pt.x
      positions[k + 1] = pt.y
      positions[k + 2] = pt.z

      const q = (i * cols + j) * 2
      uvs[q] = m.p * uvScale[0]
      uvs[q + 1] = (theta / Math.PI) * uvScale[1]
    }
  }

  const indices: number[] = []
  for (let i = 0; i < su; i++) {
    for (let j = 0; j < sv; j++) {
      const a = i * cols + j
      const b = (i + 1) * cols + j
      const c = (i + 1) * cols + j + 1
      const d = i * cols + j + 1
      if (clamped[a] && clamped[b] && clamped[c] && clamped[d]) continue
      if (flip) indices.push(a, c, b, a, d, c)
      else indices.push(a, b, c, a, c, d)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  return finish(geo)
}

/**
 * The visible skin. UV scale is set so one knit loop lands at ~1.8 mm on the
 * real shoe — get this wrong and the texture aliases into corduroy stripes at
 * any distance.
 */
export function buildUpper(): THREE.BufferGeometry {
  return buildShell(124, 76, (u, v) => ({ p: easeEnds(u), theta: v * Math.PI, off: 0 }), {
    trim: true,
    uvScale: [2.6, 2.3],
    wrinkle: true,
  })
}

/**
 * Inner skin, kept a separate part rather than welded to the outer one. It is
 * only ever seen through the collar, so it gets its own dark material and is
 * excluded from the occlusion bake — the two together cost less and look more
 * like the inside of a shoe than a baked shell ever did.
 */
export function buildLining(): THREE.BufferGeometry {
  return buildShell(
    96,
    58,
    (u, v) => ({ p: easeEnds(u), theta: v * Math.PI, off: -0.014 }),
    { trim: true, flip: true, uvScale: [2.6, 2.3] },
  )
}

/* ------------------------------------------------------------------ *
 * padded sheets — overlays with real thickness
 * ------------------------------------------------------------------ */

export function buildPaddedSheet(
  su: number,
  sv: number,
  map: SurfaceMap,
  thickness: number,
  uvScale: [number, number] = [1, 1],
): THREE.BufferGeometry {
  const cols = sv + 1
  const face = (su + 1) * cols
  const positions = new Float32Array(face * 2 * 3)
  const uvs = new Float32Array(face * 2 * 2)

  for (let i = 0; i <= su; i++) {
    for (let j = 0; j <= sv; j++) {
      const u = i / su
      const v = j / sv
      const m = map(u, v)
      const idx = i * cols + j

      const front = upperPoint(m.p, m.theta, m.off)
      const back = upperPoint(m.p, m.theta, m.off - thickness)

      positions.set([front.x, front.y, front.z], idx * 3)
      positions.set([back.x, back.y, back.z], (face + idx) * 3)
      uvs.set([u * uvScale[0], v * uvScale[1]], idx * 2)
      uvs.set([u * uvScale[0], v * uvScale[1]], (face + idx) * 2)
    }
  }

  const indices: number[] = []
  for (let i = 0; i < su; i++) {
    for (let j = 0; j < sv; j++) {
      const a = i * cols + j
      const b = (i + 1) * cols + j
      const c = (i + 1) * cols + j + 1
      const d = i * cols + j + 1
      indices.push(a, b, c, a, c, d)
      indices.push(face + a, face + c, face + b, face + a, face + d, face + c)
    }
  }

  // Wall the four edges so the sheet reads as a bonded panel, not a decal.
  const edge = (get: (t: number) => number, steps: number) => {
    for (let t = 0; t < steps; t++) {
      const a = get(t)
      const b = get(t + 1)
      indices.push(a, face + a, face + b, a, face + b, b)
    }
  }
  edge((t) => t * cols, su)
  edge((t) => (su - t) * cols + sv, su)
  edge((t) => sv - t, sv)
  edge((t) => su * cols + t, sv)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  return finish(geo)
}

/* ------------------------------------------------------------------ *
 * sole units — swept from the footprint outline
 * ------------------------------------------------------------------ */

interface SoleOpts {
  yLo: (p: number) => number
  yHi: (p: number) => number
  widthK: (p: number) => number
  /** Outward displacement along the footprint normal, by height. Shapes the sidewall. */
  bulge: (v: number) => number
  segP?: number
  segV?: number
  /** Emit an `aGrad` attribute (0 at the ground, 1 at the top) for gradient shading. */
  grad?: boolean
  /** Restrict to a slice of the length — used to cut the outsole into pods. */
  p0?: number
  p1?: number
  /** Fraction of the slice over which a cut end narrows to a point. */
  taper?: number
}

export function buildSole(opts: SoleOpts): THREE.BufferGeometry {
  const {
    yLo,
    yHi,
    widthK,
    bulge,
    segP = 150,
    segV = 16,
    grad = false,
    p0 = 0,
    p1 = 1,
    taper = 0.14,
  } = opts

  const cutLo = p0 > 0.001
  const cutHi = p1 < 0.999

  // Footprint outline, sampled tighter at the ends.
  const ps: number[] = []
  const lat: THREE.Vector2[] = []
  const med: THREE.Vector2[] = []
  for (let i = 0; i <= segP; i++) {
    const f = 0.5 - 0.5 * Math.cos((Math.PI * i) / segP)
    const p = p0 + (p1 - p0) * f
    let k = widthK(p)
    if (cutLo) k *= smooth(f / taper)
    if (cutHi) k *= smooth((1 - f) / taper)
    const w = halfWidth(p) * k
    ps.push(p)
    lat.push(new THREE.Vector2(p - 0.5, w))
    med.push(new THREE.Vector2(p - 0.5, -w * medialScale(p)))
  }

  const normalsOf = (pts: THREE.Vector2[], side: number) =>
    pts.map((_, i) => {
      const a = pts[Math.max(0, i - 1)]
      const b = pts[Math.min(pts.length - 1, i + 1)]
      const tx = b.x - a.x
      const tz = b.y - a.y
      const len = Math.hypot(tx, tz) || 1
      return side > 0
        ? new THREE.Vector2(-tz / len, tx / len)
        : new THREE.Vector2(tz / len, -tx / len)
    })

  const latN = normalsOf(lat, 1)
  const medN = normalsOf(med, -1)

  const positions: number[] = []
  const uvs: number[] = []
  const grads: number[] = []
  const indices: number[] = []

  const push = (x: number, y: number, z: number, g: number) => {
    positions.push(x, y, z)
    uvs.push(x * 2.4 + 0.5, z * 2.4 + 0.5)
    grads.push(g)
    return positions.length / 3 - 1
  }

  const ringLen = segP * 2
  const rings: number[][] = []
  for (let vi = 0; vi <= segV; vi++) {
    const v = vi / segV
    const off = bulge(v)
    const ring: number[] = []

    for (let i = 0; i <= segP; i++) {
      const p = ps[i]
      const y = lerp(yLo(p), yHi(p), v)
      ring.push(push(lat[i].x + latN[i].x * off, y, lat[i].y + latN[i].y * off, v))
    }
    for (let i = segP - 1; i >= 1; i--) {
      const p = ps[i]
      const y = lerp(yLo(p), yHi(p), v)
      ring.push(push(med[i].x + medN[i].x * off, y, med[i].y + medN[i].y * off, v))
    }
    rings.push(ring)
  }

  for (let vi = 0; vi < segV; vi++) {
    const r0 = rings[vi]
    const r1 = rings[vi + 1]
    for (let k = 0; k < ringLen; k++) {
      const kn = (k + 1) % ringLen
      indices.push(r0[k], r1[k], r1[kn], r0[k], r1[kn], r0[kn])
    }
  }

  // Caps bridge lateral <-> medial at matching stations, so they follow the rocker.
  const capStrip = (vi: number, faceDown: boolean) => {
    const ring = rings[vi]
    for (let i = 0; i < segP; i++) {
      const l0 = ring[i]
      const l1 = ring[i + 1]
      const m0 = i === 0 ? ring[0] : ring[ringLen - i]
      const m1 = i + 1 === segP ? ring[segP] : ring[ringLen - i - 1]
      if (faceDown) indices.push(l0, m0, m1, l0, m1, l1)
      else indices.push(l0, l1, m1, l0, m1, m0)
    }
  }
  capStrip(0, true)
  capStrip(segV, false)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  if (grad) geo.setAttribute('aGrad', new THREE.Float32BufferAttribute(grads, 1))
  geo.setIndex(indices)
  return finish(geo)
}

const outsoleBulge = spline([
  [0, -0.016],
  [0.35, -0.001],
  [0.7, 0.001],
  [1, -0.004],
])

const midsoleBulge = spline([
  [0, -0.022],
  [0.12, -0.004],
  [0.3, 0.006],
  [0.5, 0.008],
  [0.72, 0.0],
  [0.88, -0.014],
  [1, -0.032],
])

const midsoleLo = (p: number) => groundY(p) + 0.004

/**
 * Rubber is two proud pods, not a slab — the arch is left as bare foam, which
 * is what actually separates a racing outsole from a trainer's.
 */
export const buildOutsole = () =>
  mergeGeometries(
    [
      buildSole({
        yLo: groundY,
        yHi: outsoleTopY,
        widthK: () => 1.03,
        bulge: outsoleBulge,
        segP: 84,
        segV: 6,
        p0: 0,
        p1: 0.365,
        taper: 0.2,
      }),
      buildSole({
        yLo: groundY,
        yHi: outsoleTopY,
        widthK: () => 1.03,
        bulge: outsoleBulge,
        segP: 96,
        segV: 6,
        p0: 0.435,
        p1: 1,
        taper: 0.16,
      }),
    ],
    false,
  )!

export const buildMidsole = () =>
  buildSole({
    yLo: midsoleLo,
    yHi: midsoleTopY,
    widthK: () => 1.005,
    bulge: midsoleBulge,
    segP: 130,
    segV: 16,
    grad: true,
  })

/** A 1.3 mm carbon edge running the length of the foam — the racing tell. */
export const buildPlate = () =>
  buildSole({
    yLo: (p) => lerp(midsoleLo(p), midsoleTopY(p), 0.32),
    yHi: (p) => lerp(midsoleLo(p), midsoleTopY(p), 0.45),
    widthK: () => 1.005,
    bulge: (v) => midsoleBulge(0.32 + v * 0.13) + 0.005,
    segP: 120,
    segV: 4,
    p0: 0.045,
    p1: 0.965,
    taper: 0.1,
  })

/* ------------------------------------------------------------------ *
 * tubes — collar roll and laces
 * ------------------------------------------------------------------ */

interface TubeOpts {
  radial?: number
  closed?: boolean
  /** Squash across the frame normal — 1 is round, 0.3 is a flat lace. */
  flatten?: number
  /** Align frames to this axis instead of parallel-transporting. */
  up?: THREE.Vector3
}

export function buildTube(
  pts: THREE.Vector3[],
  radius: (t: number) => number,
  opts: TubeOpts = {},
): THREE.BufferGeometry {
  const { radial = 12, closed = false, flatten = 1, up } = opts
  const n = pts.length

  const tangents: THREE.Vector3[] = []
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)]
    const b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]
    tangents.push(b.clone().sub(a).normalize())
  }

  const normals: THREE.Vector3[] = []

  if (up) {
    // Flat laces need their width lying in the surface, so the frame is pinned
    // to an axis rather than free to twist.
    for (let i = 0; i < n; i++) {
      const bin = new THREE.Vector3().crossVectors(tangents[i], up).normalize()
      normals.push(new THREE.Vector3().crossVectors(bin, tangents[i]).normalize())
    }
  } else {
    let nrm = new THREE.Vector3(0, 1, 0)
    if (Math.abs(nrm.dot(tangents[0])) > 0.9) nrm.set(1, 0, 0)
    nrm.sub(tangents[0].clone().multiplyScalar(nrm.dot(tangents[0]))).normalize()
    normals.push(nrm.clone())

    const axis = new THREE.Vector3()
    for (let i = 1; i < n; i++) {
      axis.crossVectors(tangents[i - 1], tangents[i])
      if (axis.lengthSq() > 1e-12) {
        const angle = Math.acos(THREE.MathUtils.clamp(tangents[i - 1].dot(tangents[i]), -1, 1))
        nrm = nrm.clone().applyAxisAngle(axis.normalize(), angle)
      } else {
        nrm = nrm.clone()
      }
      nrm.sub(tangents[i].clone().multiplyScalar(nrm.dot(tangents[i]))).normalize()
      normals.push(nrm.clone())
    }

    if (closed) {
      const first = normals[0]
      const last = normals[n - 1]
      const bin = new THREE.Vector3().crossVectors(tangents[0], first)
      const residual = Math.atan2(last.dot(bin), last.dot(first))
      for (let i = 0; i < n; i++) {
        normals[i].applyAxisAngle(tangents[i], (-residual * i) / (n - 1))
      }
    }
  }

  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const r = radius(t)
    const bin = new THREE.Vector3().crossVectors(tangents[i], normals[i]).normalize()
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2
      const c = Math.cos(a) * r * flatten
      const s = Math.sin(a) * r
      positions.push(
        pts[i].x + normals[i].x * c + bin.x * s,
        pts[i].y + normals[i].y * c + bin.y * s,
        pts[i].z + normals[i].z * c + bin.z * s,
      )
      uvs.push(t * 14, j / radial)
    }
  }

  const cols = radial + 1
  const last = closed ? n : n - 1
  for (let i = 0; i < last; i++) {
    const i1 = (i + 1) % n
    for (let j = 0; j < radial; j++) {
      const a = i * cols + j
      const b = i1 * cols + j
      indices.push(a, b, b + 1, a, b + 1, a + 1)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  return finish(geo)
}

const v3 = (p: Vec3) => new THREE.Vector3(p.x, p.y, p.z)

/** Padded roll around the entire topline, from heel to throat and back. */
export function buildCollar(): THREE.BufferGeometry {
  const steps = 104
  const pts: THREE.Vector3[] = []
  const rad: number[] = []

  for (let i = 0; i < steps; i++) {
    const p = (i / steps) * THROAT_END
    pts.push(v3(riml(p, -1, -0.003)))
    rad.push(collarRadius(p))
  }
  for (let i = steps; i > 0; i--) {
    const p = (i / steps) * THROAT_END
    pts.push(v3(riml(p, 1, -0.003)))
    rad.push(collarRadius(p))
  }

  return buildTube(pts, (t) => rad[Math.min(rad.length - 1, Math.round(t * (rad.length - 1)))], {
    radial: 10,
    closed: true,
  })
}

/** A shallower throat keeps the lacing tight to the shoe instead of spanning
    a gap and reading as loose rods. */
const tongueOff = spline([
  [0.2, 0.038],
  [0.27, 0.024],
  [0.33, 0.008],
  [0.4, -0.006],
  [0.48, -0.016],
  [0.62, -0.019],
  [0.74, -0.018],
  [0.8, -0.015],
])

export function buildTongue(): THREE.BufferGeometry {
  return buildPaddedSheet(
    44,
    20,
    (u, v) => {
      const p = lerp(0.225, 0.775, u)
      const a = openAngle(Math.max(p, 0.27)) * 0.92
      return { p, theta: HALF_PI + (v * 2 - 1) * a, off: tongueOff(p) }
    },
    0.016,
    [2.4, 1.6],
  )
}

/** First station at which the topline has opened to `angle`. */
function toplineReaches(angle: number): number {
  if (angle <= 0) return 0.006
  for (let i = 0; i <= 200; i++) {
    const p = (i / 200) * THROAT_END
    if (openAngle(p) >= angle) return p
  }
  return 1
}

/** Sculpted external heel clip whose top edge chases the collar. */
export function buildHeelClip(): THREE.BufferGeometry {
  return buildPaddedSheet(
    56,
    20,
    (u, v) => {
      const theta = lerp(0.025 * Math.PI, 0.975 * Math.PI, u)
      const off = Math.abs(theta - HALF_PI)
      const bound = toplineReaches(off - 0.07)
      const design = 0.05 + 0.082 * Math.pow(off / HALF_PI, 0.95)
      return { p: lerp(0.004, Math.min(bound, design), v), theta, off: 0.004 }
    },
    0.007,
    [3, 1],
  )
}

/** Toe bumper: wraps furthest back along the sides, shallow over the top. */
export function buildToeCap(): THREE.BufferGeometry {
  return buildPaddedSheet(
    48,
    16,
    (u, v) => {
      const theta = lerp(0.05 * Math.PI, 0.95 * Math.PI, u)
      const pMin = 0.888 + 0.05 * Math.pow(Math.sin(theta), 1.4)
      return { p: lerp(1, pMin, v), theta, off: 0.004 }
    },
    0.008,
    [3, 1],
  )
}

/**
 * Three bars a side, laid on the last as padded panels so each catches its own
 * highlight instead of reading as a printed decal.
 */
export function buildBars(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  for (const side of [-1, 1]) {
    for (let k = 0; k < BAR_BASE.length; k++) {
      parts.push(
        buildPaddedSheet(
          28,
          8,
          (u, v) => {
            const { p, theta } = barPoint(k, u, v, side)
            return { p, theta, off: 0.008 }
          },
          0.01,
          [1, 1],
        ),
      )
    }
  }
  return mergeGeometries(parts, false)!
}

const LACE_P = [0.4, 0.465, 0.53, 0.595, 0.66]
const UP = new THREE.Vector3(0, 1, 0)

export function buildLaces(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const eye = (i: number, side: number) => v3(riml(LACE_P[i], side, -0.01))

  const cross = (i: number, side: number) => {
    const a = eye(i, side)
    const b = eye(i + 1, -side)
    const pMid = (LACE_P[i] + LACE_P[i + 1]) / 2
    const mid = v3(upperPoint(pMid, HALF_PI, tongueOff(pMid) + 0.016))
    const curve = new THREE.CatmullRomCurve3([a, mid, b], false, 'catmullrom', 0.5)
    parts.push(buildTube(curve.getPoints(20), () => 0.013, { radial: 10, flatten: 0.3, up: UP }))
  }

  for (let i = 0; i < LACE_P.length - 1; i++) {
    cross(i, -1)
    cross(i, 1)
  }

  // Ends run forward and lie flat on the tongue rather than standing up.
  for (const side of [-1, 1]) {
    const a = eye(0, side)
    const b = v3(upperPoint(0.315, HALF_PI + side * 0.3, tongueOff(0.315) + 0.011))
    const c = v3(upperPoint(0.25, HALF_PI + side * 0.46, tongueOff(0.25) + 0.009))
    const curve = new THREE.CatmullRomCurve3([a, b, c], false, 'catmullrom', 0.5)
    parts.push(
      buildTube(curve.getPoints(22), (t) => 0.013 * (1 - 0.25 * t), {
        radial: 10,
        flatten: 0.3,
        up: UP,
      }),
    )
  }

  return mergeGeometries(parts, false)!
}

/**
 * Running stitch, laid as individual angled threads rather than a dashed line.
 *
 * Nothing says "moulded in one piece" like a shoe with no thread on it. Each
 * stitch is a two-point tube tilted off the seam direction, which is how a
 * lockstitch actually sits in fabric.
 */
function buildStitchRun(
  at: (t: number) => { p: number; theta: number },
  count: number,
  off: number,
  length = 0.011,
  radius = 0.0018,
): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = []

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count
    const d = 0.4 / count
    const a = at(Math.max(0, t - d))
    const b = at(Math.min(1, t + d))

    // Tilt alternates a touch so the run does not look printed.
    const tilt = i % 2 ? 0.5 : -0.34
    const scale = length / Math.max(1e-5, Math.hypot(b.p - a.p, (b.theta - a.theta) * 0.11))

    const mid = at(t)
    const dp = (b.p - a.p) * scale * 0.5
    const dth = (b.theta - a.theta) * scale * 0.5 + tilt * 0.012

    const s0 = upperPoint(mid.p - dp, mid.theta - dth, off)
    const s1 = upperPoint(mid.p + dp, mid.theta + dth, off)

    out.push(buildTube([v3(s0), v3(s1)], () => radius, { radial: 6, flatten: 0.75 }))
  }

  return out
}

export function buildStitching(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []

  for (const side of [-1, 1]) {
    // Parallel to the topline, set in from the collar roll.
    parts.push(
      ...buildStitchRun(
        (t) => {
          const p = 0.03 + t * (THROAT_END - 0.06)
          return { p, theta: HALF_PI + side * Math.max(0, openAngle(p) - 0.16) }
        },
        44,
        -0.001,
      ),
    )

    // Around the toe bumper.
    parts.push(
      ...buildStitchRun(
        (t) => {
          const theta = lerp(0.1 * Math.PI, 0.9 * Math.PI, t)
          return { p: 0.888 + 0.05 * Math.pow(Math.sin(theta), 1.4) - 0.012, theta }
        },
        18,
        0.006,
        0.009,
      ),
    )
  }

  return mergeGeometries(parts, false)!
}

/** Floor of the shoe cavity, so the collar opening reads as depth not a hole. */
export function buildFootbed(): THREE.BufferGeometry {
  const su = 90
  const sv = 14
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let i = 0; i <= su; i++) {
    const p = lerp(0.035, 0.95, i / su)
    const w = halfWidth(p) * upperWidthK(p) * 0.9
    const y = midsoleTopY(p) - 0.01
    for (let j = 0; j <= sv; j++) {
      const t = j / sv
      const z = lerp(-w * medialScale(p), w, t)
      positions.push(p - 0.5, y, z)
      uvs.push(p * 4, t)
    }
  }
  for (let i = 0; i < su; i++) {
    for (let j = 0; j < sv; j++) {
      const a = i * (sv + 1) + j
      const b = (i + 1) * (sv + 1) + j
      indices.push(a, b, b + 1, a, b + 1, a + 1)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  return finish(geo)
}

/** Heel pull tab. */
export function buildPullTab(): THREE.BufferGeometry {
  return buildPaddedSheet(
    18,
    12,
    (u, v) => ({
      p: 0.006 + v * 0.011,
      theta: lerp(0.445 * Math.PI, 0.555 * Math.PI, u),
      off: 0.005 + v * 0.017,
    }),
    0.004,
    [1, 1],
  )
}

/** Anchor points used by the hotspot view. */
const barMid = barPoint(1, 0.55, 0.5, 1)

export const ANCHORS = {
  collar: upperPoint(0.14, HALF_PI + openAngle(0.14) + 0.1, 0.03),
  laces: upperPoint(0.5, HALF_PI, tongueOff(0.5) + 0.05),
  bars: upperPoint(barMid.p, barMid.theta, 0.04),
  midsole: { x: 0.18, y: midsoleTopY(0.68) * 0.55, z: halfWidth(0.68) * 1.06 },
  outsole: { x: -0.22, y: outsoleTopY(0.28) * 0.5, z: halfWidth(0.28) * 1.06 },
  toe: upperPoint(0.9, 0.72 * Math.PI, 0.04),
}
