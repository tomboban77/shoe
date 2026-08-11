import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * Baked ambient occlusion, written to an `aAO` vertex attribute.
 *
 * This is the single largest difference between "3D model" and "photograph".
 * Direct light and reflections were already right; what was missing is that
 * nothing on the shoe darkened where two parts meet — under the collar roll,
 * in the seam where the upper lands on the foam, behind the side bars, inside
 * the throat. Without it every part reads as a decal floating on the one below.
 *
 * Screen-space AO would need a post pass this canvas can't run (it is
 * alpha-composited over the page so the shoe can crop a headline). Baking is
 * better anyway: the shoe never deforms, so the occlusion is correct for every
 * frame and costs nothing at runtime.
 *
 * The bake is a generator so the caller can spread it across frames and drive
 * the preloader with real progress instead of a fake timer.
 */

/** Eight rays alone would be visibly blotchy; the smoothing pass below is what
    buys the low sample count, and it is far cheaper than more rays. */
const RAYS = 8
const REACH = 0.14 // ~37 mm. Past this, occlusion stops reading as contact.
const STRENGTH = 0.95
const FLOOR = 0.2 // never fully black; there is always some bounce
const TIME_CAP = 4000 // hard ceiling — a slow machine gets partial AO, not a hang

/** Interior and hairline parts: baking them costs real time and buys nothing.
    A flat value is both cheaper and, for the lining, more accurate. */
const CONSTANT: Record<string, number> = {
  lining: 0.4,
  footbed: 0.3,
  stitching: 0.82,
}

/** Kept out of the occluder too — the lining hides inside the upper and the
    stitching is thread. Neither casts occlusion anyone can see. */
const NOT_OCCLUDERS = new Set(['lining', 'stitching'])

/** Cosine-weighted hemisphere directions, spread by the golden angle. */
function hemisphere(n: number) {
  const dirs: THREE.Vector3[] = []
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < n; i++) {
    const y = Math.sqrt((i + 0.5) / n)
    const r = Math.sqrt(1 - y * y)
    const a = i * golden
    dirs.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))
  }
  return dirs
}

function positionOnly(geo: THREE.BufferGeometry) {
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', geo.getAttribute('position'))
  const idx = geo.getIndex()
  if (idx) out.setIndex(idx)
  return out
}

/** Give every part a neutral attribute up front so shaders compile before the
    bake finishes — and so a failed bake degrades to "no AO", not to a crash. */
export function seedAO(parts: Record<string, THREE.BufferGeometry>) {
  for (const [key, geo] of Object.entries(parts)) {
    if (geo.getAttribute('aAO')) continue
    const n = geo.getAttribute('position').count
    const fill = CONSTANT[key] ?? 1
    geo.setAttribute('aAO', new THREE.BufferAttribute(new Float32Array(n).fill(fill), 1))
  }
}

export function* bakeAO(
  parts: Record<string, THREE.BufferGeometry>,
  budgetPerSlice = 140,
): Generator<number, void, unknown> {
  const entries = Object.entries(parts)
  const targets = entries.filter(([key]) => !(key in CONSTANT))

  let bvh: MeshBVH
  try {
    const occluders = entries
      .filter(([key]) => !NOT_OCCLUDERS.has(key))
      .map(([, geo]) => positionOnly(geo))
    const merged = mergeGeometries(occluders, false)
    if (!merged) return
    // Fatter leaves build markedly faster and barely cost anything on queries
    // this short-ranged.
    bvh = new MeshBVH(merged, { targetLeafSize: 16 })
  } catch {
    return // seedAO already left everything at a sane value
  }

  const dirs = hemisphere(RAYS)
  const total = targets.reduce((n, [, g]) => n + g.getAttribute('position').count, 0)
  const started = performance.now()
  let done = 0

  const ray = new THREE.Ray()
  const nrm = new THREE.Vector3()
  const tanA = new THREE.Vector3()
  const tanB = new THREE.Vector3()
  const up = new THREE.Vector3()

  for (const [, geo] of targets) {
    const pos = geo.getAttribute('position') as THREE.BufferAttribute
    const nor = geo.getAttribute('normal') as THREE.BufferAttribute
    const ao = geo.getAttribute('aAO') as THREE.BufferAttribute
    const count = pos.count
    let sliceLeft = budgetPerSlice

    for (let i = 0; i < count; i++) {
      nrm.fromBufferAttribute(nor, i)
      if (!Number.isFinite(nrm.x) || nrm.lengthSq() < 1e-8) {
        done++
        continue
      }
      nrm.normalize()

      // Lift the origin off the surface, or every ray hits its own triangle.
      ray.origin.fromBufferAttribute(pos, i).addScaledVector(nrm, 0.0012)

      up.set(0, 1, 0)
      if (Math.abs(nrm.y) > 0.94) up.set(1, 0, 0)
      tanA.crossVectors(up, nrm).normalize()
      tanB.crossVectors(nrm, tanA)

      let hits = 0
      for (const d of dirs) {
        ray.direction
          .copy(tanA)
          .multiplyScalar(d.x)
          .addScaledVector(nrm, d.y)
          .addScaledVector(tanB, d.z)
          .normalize()

        // Bounding the ray is not an optimisation, it is the whole cost model:
        // unbounded, every miss walks the entire tree looking for a closest hit
        // that will be thrown away anyway.
        const hit = bvh.raycastFirst(ray, THREE.DoubleSide, 0, REACH)
        // Distance-weighted: a wall 37 mm off shades far less than a crease.
        if (hit) hits += 1 - hit.distance / REACH
      }

      ao.setX(i, Math.max(FLOOR, 1 - (hits / RAYS) * STRENGTH))

      done++
      if (--sliceLeft <= 0) {
        if (performance.now() - started > TIME_CAP) {
          ao.needsUpdate = true
          return
        }
        sliceLeft = budgetPerSlice
        yield done / total
      }
    }

    smoothAO(geo, 2)
    ao.needsUpdate = true
    yield done / total
  }
}

/**
 * Average each vertex with its edge neighbours, twice.
 *
 * Low sample counts leave AO quantised into visible blotches. Smoothing over
 * the existing index buffer costs a couple of linear passes and cleans that up
 * completely — far cheaper than the extra rays it replaces.
 */
function smoothAO(geo: THREE.BufferGeometry, iterations: number) {
  const ao = geo.getAttribute('aAO') as THREE.BufferAttribute
  const index = geo.getIndex()
  if (!index) return

  const n = ao.count
  const src = ao.array as Float32Array
  const sum = new Float32Array(n)
  const count = new Float32Array(n)
  const idx = index.array

  for (let pass = 0; pass < iterations; pass++) {
    sum.fill(0)
    count.fill(0)

    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i]
      const b = idx[i + 1]
      const c = idx[i + 2]
      sum[a] += src[b] + src[c]
      sum[b] += src[a] + src[c]
      sum[c] += src[a] + src[b]
      count[a] += 2
      count[b] += 2
      count[c] += 2
    }

    for (let i = 0; i < n; i++) {
      if (count[i] > 0) src[i] = (src[i] + sum[i] / count[i]) * 0.5
    }
  }
}

/**
 * Route `aAO` into the lighting exactly where three's own `aoMap` would go —
 * indirect diffuse, plus a roughness-aware term on indirect specular so
 * crevices stop mirroring the studio strips back at the camera.
 */
export function patchAO(mat: THREE.Material) {
  const prior = mat.onBeforeCompile.bind(mat)

  mat.onBeforeCompile = (shader, renderer) => {
    prior(shader, renderer)

    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'attribute float aAO;\nvarying float vAO;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvAO = aAO;')

    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'varying float vAO;\nvoid main() {')
      .replace(
        '#include <aomap_fragment>',
        `float bakedAO = vAO;
        reflectedLight.indirectDiffuse *= bakedAO;
        #if defined( USE_ENVMAP ) && defined( STANDARD )
          float aoDotNV = saturate( dot( geometryNormal, geometryViewDir ) );
          reflectedLight.indirectSpecular *= computeSpecularOcclusion( aoDotNV, bakedAO, material.roughness );
        #endif
        #include <aomap_fragment>`,
      )
  }

  // Must be unique per material: a shared key lets three hand two materials
  // with matching parameters the same compiled program, and these all carry
  // different injected code.
  mat.customProgramCacheKey = () => `ao-${mat.uuid}`
  mat.needsUpdate = true
}
