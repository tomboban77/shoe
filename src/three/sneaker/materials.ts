import * as THREE from 'three'

/* ------------------------------------------------------------------ *
 * procedural texture kit — no network, no binary assets
 * ------------------------------------------------------------------ */

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function valueNoise(x: number, y: number) {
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

function fbm(x: number, y: number, octaves = 4) {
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

/** Sobel a height field into a tangent-space normal map. */
function heightToNormal(height: Float32Array, size: number, strength: number) {
  const data = new Uint8Array(size * size * 4)
  const at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)]

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx =
        at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) -
        (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1))
      const dy =
        at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) -
        (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1))

      const nx = -dx * strength
      const ny = -dy * strength
      const len = Math.hypot(nx, ny, 1)
      const i = (y * size + x) * 4
      data[i] = ((nx / len) * 0.5 + 0.5) * 255
      data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255
      data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255
      data[i + 3] = 255
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.needsUpdate = true
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.anisotropy = 8
  return tex
}

function grayTexture(size: number, fn: (u: number, v: number) => number) {
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const g = Math.max(0, Math.min(1, fn(x / size, y / size))) * 255
      const i = (y * size + x) * 4
      data[i] = data[i + 1] = data[i + 2] = g
      data[i + 3] = 255
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.needsUpdate = true
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.anisotropy = 8
  return tex
}

/** Staggered loops of an engineered knit. */
function knitHeight(size: number) {
  const h = new Float32Array(size * size)
  const cols = 58
  const rows = 44
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      const gy = v * rows
      const row = Math.floor(gy)
      const gx = u * cols + (row % 2) * 0.5
      const cx = gx - Math.floor(gx) - 0.5
      const cy = gy - Math.floor(gy) - 0.5
      // Yarn is never laid down on a perfect lattice. Jittering each loop's
      // size and seat is the difference between knit and insect screen.
      const j = hash(Math.floor(gx), row)
      const j2 = hash(row, Math.floor(gx) + 71)
      const d = Math.hypot((cx + (j - 0.5) * 0.18) * 1.0, (cy + (j2 - 0.5) * 0.14) * 1.2)
      let loop = Math.max(0, 1 - d * (1.85 + j * 0.45))
      loop *= loop
      // Keep the course thread faint. Push it and the loops merge into
      // continuous ribs that read as corduroy from any distance.
      const course = 0.04 * Math.max(0, Math.sin((gy - Math.floor(gy)) * Math.PI)) ** 2
      const grain = fbm(u * 260, v * 260, 3) * 0.12
      h[y * size + x] = loop * 0.84 + course + grain
    }
  }
  return h
}

/** Chevron lug pattern for the rubber. */
function treadHeight(size: number) {
  const h = new Float32Array(size * size)
  const cols = 11
  const rows = 16
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      const skew = u + (Math.abs(v * rows - Math.floor(v * rows) - 0.5) - 0.25) * 0.22
      const gy = v * rows
      const row = Math.floor(gy)
      const gx = skew * cols + (row % 2) * 0.5
      const cx = Math.abs(gx - Math.floor(gx) - 0.5)
      const cy = Math.abs(gy - Math.floor(gy) - 0.5)
      const lug =
        Math.max(0, 1 - Math.pow(cx / 0.36, 6)) * Math.max(0, 1 - Math.pow(cy / 0.34, 6))
      const grip = fbm(u * 400, v * 400, 2) * 0.14
      h[y * size + x] = lug * 0.85 + grip
    }
  }
  return h
}

/** Closed-cell foam: fine pitting with a slow swell across the surface. */
function foamHeight(size: number) {
  const h = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      const cell = 1 - Math.pow(fbm(u * 150, v * 150, 3), 1.7)
      h[y * size + x] = cell * 0.35 + fbm(u * 9, v * 9, 3) * 0.65
    }
  }
  return h
}

let cache: ReturnType<typeof buildTextures> | null = null

function buildTextures() {
  const knitNormal = heightToNormal(knitHeight(512), 512, 2.6)
  const treadNormal = heightToNormal(treadHeight(512), 512, 3.4)
  const foamNormal = heightToNormal(foamHeight(256), 256, 0.9)

  const knitRough = grayTexture(256, (u, v) => 0.68 + fbm(u * 70, v * 70, 3) * 0.34)
  const foamRough = grayTexture(256, (u, v) => 0.42 + fbm(u * 14, v * 14, 4) * 0.4)
  const leatherRough = grayTexture(256, (u, v) => 0.2 + fbm(u * 40, v * 40, 4) * 0.3)

  // Repeats are set against the UV scales in build.ts so real-world feature
  // sizes land right: ~1.8 mm knit loops, ~12 mm outsole lugs, ~0.7 mm foam cells.
  knitNormal.repeat.set(1, 1)
  treadNormal.repeat.set(0.8, 0.8)
  foamNormal.repeat.set(1.2, 1.2)
  knitRough.repeat.set(0.8, 0.8)
  foamRough.repeat.set(0.6, 0.6)
  leatherRough.repeat.set(1.5, 1.5)

  return { knitNormal, treadNormal, foamNormal, knitRough, foamRough, leatherRough }
}

export function textures() {
  if (!cache) cache = buildTextures()
  return cache
}

/* ------------------------------------------------------------------ *
 * midsole gradient — two colours mixed by stack height, animatable
 * ------------------------------------------------------------------ */

export type GradientMaterial = THREE.MeshPhysicalMaterial & {
  userData: { low: THREE.Color; mid: THREE.Color; high: THREE.Color }
}

/**
 * Three-stop vertical gradient across the foam stack, driven by the `aGrad`
 * attribute the sole builder writes. Two stops read as a flat wash; the third
 * is what makes the midsole look like cured foam catching light rather than
 * painted plastic. Colours live on the material so a colourway change can be
 * lerped in place.
 */
export function makeGradientMaterial(
  params: THREE.MeshPhysicalMaterialParameters,
  low: THREE.Color,
  mid: THREE.Color,
  high: THREE.Color,
): GradientMaterial {
  const mat = new THREE.MeshPhysicalMaterial(params) as GradientMaterial
  mat.userData = { low, mid, high }

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLow = { value: mat.userData.low }
    shader.uniforms.uMid = { value: mat.userData.mid }
    shader.uniforms.uHigh = { value: mat.userData.high }

    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'attribute float aGrad;\nvarying float vGrad;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvGrad = aGrad;')

    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        'uniform vec3 uLow;\nuniform vec3 uMid;\nuniform vec3 uHigh;\nvarying float vGrad;\nvoid main() {',
      )
      .replace(
        'vec4 diffuseColor = vec4( diffuse, opacity );',
        `vec3 stackCol = mix( uLow, uMid, smoothstep( 0.0, 0.42, vGrad ) );
        stackCol = mix( stackCol, uHigh, smoothstep( 0.38, 0.86, vGrad ) );
        vec4 diffuseColor = vec4( stackCol, opacity );`,
      )
      // Sidewalls polish up toward the top so the stack reads as cured foam.
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix( roughnessFactor, roughnessFactor * 0.58, smoothstep( 0.3, 1.0, vGrad ) );`,
      )
  }

  return mat
}
