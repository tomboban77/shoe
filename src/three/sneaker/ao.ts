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
 * Screen-space AO would need a post pass, which this canvas can't run (it is
 * alpha-composited over the page so the shoe can crop a headline). Baking is
 * better anyway: the shoe never deforms, so the occlusion is correct for every
 * frame and costs nothing at runtime.
 *
 * The bake is a generator so the caller can spread it across frames and drive
 * the preloader with real progress instead of a fake timer.
 */

const RAYS = 16
const REACH = 0.15 // ~40 mm — beyond this, occlusion stops reading as contact
const STRENGTH = 0.92
const FLOOR = 0.22 // never fully black; there is always some bounce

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
  for (const geo of Object.values(parts)) {
    if (geo.getAttribute('aAO')) continue
    const n = geo.getAttribute('position').count
    geo.setAttribute('aAO', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1))
  }
}

/** Small slices; the caller loops until it has spent its frame budget, so the
    bake self-tunes to the machine instead of assuming one. */
export function* bakeAO(
  parts: Record<string, THREE.BufferGeometry>,
  budgetPerSlice = 140,
): Generator<number, void, unknown> {
  const list = Object.values(parts)

  let bvh: MeshBVH
  try {
    const occluder = mergeGeometries(list.map(positionOnly), false)
    if (!occluder) return
    bvh = new MeshBVH(occluder)
  } catch {
    return // seedAO already left everything at 1.0
  }

  const dirs = hemisphere(RAYS)
  const total = list.reduce((n, g) => n + g.getAttribute('position').count, 0)
  let done = 0

  const ray = new THREE.Ray()
  const origin = new THREE.Vector3()
  const dir = new THREE.Vector3()
  const nrm = new THREE.Vector3()
  const tanA = new THREE.Vector3()
  const tanB = new THREE.Vector3()
  const up = new THREE.Vector3()

  for (const geo of list) {
    const pos = geo.getAttribute('position') as THREE.BufferAttribute
    const nor = geo.getAttribute('normal') as THREE.BufferAttribute
    const ao = geo.getAttribute('aAO') as THREE.BufferAttribute
    const count = pos.count
    let sliceLeft = budgetPerSlice

    for (let i = 0; i < count; i++) {
      nrm.fromBufferAttribute(nor, i)
      if (!Number.isFinite(nrm.x) || nrm.lengthSq() < 1e-8) {
        ao.setX(i, 1)
        done++
        continue
      }
      nrm.normalize()

      // Lift the origin off the surface, or every ray hits its own triangle.
      origin.fromBufferAttribute(pos, i).addScaledVector(nrm, 0.0012)

      up.set(0, 1, 0)
      if (Math.abs(nrm.y) > 0.94) up.set(1, 0, 0)
      tanA.crossVectors(up, nrm).normalize()
      tanB.crossVectors(nrm, tanA)

      let hits = 0
      for (const d of dirs) {
        dir
          .copy(tanA)
          .multiplyScalar(d.x)
          .addScaledVector(nrm, d.y)
          .addScaledVector(tanB, d.z)
          .normalize()

        ray.origin.copy(origin)
        ray.direction.copy(dir)
        const hit = bvh.raycastFirst(ray, THREE.DoubleSide)
        // Distance-weighted: a wall 40 mm away shades far less than a crease.
        if (hit && hit.distance < REACH) hits += 1 - hit.distance / REACH
      }

      const occlusion = (hits / RAYS) * STRENGTH
      ao.setX(i, Math.max(FLOOR, 1 - occlusion))

      done++
      if (--sliceLeft <= 0) {
        sliceLeft = budgetPerSlice
        yield done / total
      }
    }

    ao.needsUpdate = true
    yield done / total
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
