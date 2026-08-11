import { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  buildCollar,
  buildBars,
  buildFootbed,
  buildHeelClip,
  buildLaces,
  buildLining,
  buildMidsole,
  buildOutsole,
  buildPlate,
  buildPullTab,
  buildStitching,
  buildToeCap,
  buildTongue,
  buildUpper,
} from './sneaker/build'
import { bakeAO, patchAO, seedAO } from './sneaker/ao'
import { makeGradientMaterial, textures } from './sneaker/materials'
import type { Colorway } from '../data/colorways'

/** Layer offsets used by the exploded anatomy view. */
const EXPLODE = {
  outsole: -0.24,
  midsole: -0.09,
  body: 0.08,
  lace: 0.28,
}

/* The shoe is a singleton: built once for the lifetime of the tab. Keeping it
   out of component state means StrictMode's double mount can't dispose the
   geometry out from under the live render. */
let partsCache: ReturnType<typeof makeParts> | null = null
let matsCache: ReturnType<typeof makeMaterials> | null = null

function makeParts() {
  return {
    outsole: buildOutsole(),
    midsole: buildMidsole(),
    plate: buildPlate(),
    upper: buildUpper(),
    lining: buildLining(),
    collar: buildCollar(),
    tongue: buildTongue(),
    bars: buildBars(),
    heelClip: buildHeelClip(),
    toeCap: buildToeCap(),
    laces: buildLaces(),
    stitching: buildStitching(),
    footbed: buildFootbed(),
    pullTab: buildPullTab(),
  }
}

function makeMaterials() {
  const t = textures()

  const upper = new THREE.MeshPhysicalMaterial({
    color: '#191c26',
    roughness: 0.94,
    metalness: 0,
    normalMap: t.knitNormal,
    normalScale: new THREE.Vector2(0.34, 0.34),
    roughnessMap: t.knitRough,
    sheen: 0.5,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color('#ff9a5c'),
  })

  const collar = new THREE.MeshPhysicalMaterial({
    color: '#242835',
    roughness: 0.96,
    normalMap: t.knitNormal,
    normalScale: new THREE.Vector2(0.3, 0.3),
    sheen: 1,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color('#9aa0b2'),
  })

  const tongue = new THREE.MeshPhysicalMaterial({
    color: '#191c26',
    roughness: 0.92,
    normalMap: t.knitNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    sheen: 0.75,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color('#ff9a5c'),
    side: THREE.DoubleSide,
  })

  const midsole = makeGradientMaterial(
    {
      // Foam, not lacquer. Any real clearcoat here and the stack blows out to a
      // white hull under the studio strips.
      roughness: 0.62,
      metalness: 0,
      normalMap: t.foamNormal,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughnessMap: t.foamRough,
      clearcoat: 0.1,
      clearcoatRoughness: 0.7,
    },
    new THREE.Color('#ff3300'),
    new THREE.Color('#ff8c2e'),
    new THREE.Color('#efe4d4'),
  )

  // The plate is the only near-mirror surface on the shoe. It reads as carbon
  // because it is the one thing crisp enough to reflect the studio strips.
  const plate = new THREE.MeshPhysicalMaterial({
    color: '#07080b',
    roughness: 0.16,
    metalness: 0.35,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    iridescence: 0.5,
    iridescenceIOR: 1.6,
    iridescenceThicknessRange: [120, 420],
  })

  const outsole = new THREE.MeshPhysicalMaterial({
    color: '#101219',
    roughness: 0.78,
    metalness: 0,
    normalMap: t.treadNormal,
    normalScale: new THREE.Vector2(1.3, 1.3),
    clearcoat: 0.3,
    clearcoatRoughness: 0.6,
  })

  const overlay = new THREE.MeshPhysicalMaterial({
    color: '#0b0d13',
    roughness: 0.52,
    metalness: 0,
    roughnessMap: t.leatherRough,
    clearcoat: 0.4,
    clearcoatRoughness: 0.32,
  })

  const bars = new THREE.MeshPhysicalMaterial({
    color: '#fbf7ef',
    roughness: 0.3,
    metalness: 0,
    roughnessMap: t.leatherRough,
    clearcoat: 0.7,
    clearcoatRoughness: 0.18,
  })

  const lace = new THREE.MeshPhysicalMaterial({
    color: '#14161e',
    roughness: 0.9,
    normalMap: t.knitNormal,
    normalScale: new THREE.Vector2(0.4, 0.4),
    sheen: 0.8,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color('#9aa0b2'),
  })

  const footbed = new THREE.MeshStandardMaterial({
    color: '#0b0c10',
    roughness: 0.98,
    metalness: 0,
    side: THREE.DoubleSide,
  })

  // Seen only through the collar, so it wants to go dark and stay dark.
  const lining = new THREE.MeshStandardMaterial({
    color: '#15161c',
    roughness: 0.99,
    metalness: 0,
  })

  const tab = new THREE.MeshPhysicalMaterial({
    color: '#ff5a1f',
    roughness: 0.5,
    clearcoat: 0.4,
  })

  const thread = new THREE.MeshStandardMaterial({
    color: '#7d8496',
    roughness: 0.86,
    metalness: 0,
  })

  const all = {
    upper,
    lining,
    collar,
    tongue,
    midsole,
    plate,
    outsole,
    overlay,
    bars,
    lace,
    footbed,
    tab,
    thread,
  }
  Object.values(all).forEach(patchAO)
  return all
}

export interface SneakerProps {
  colorway: Colorway
  explode: number
  onBakeProgress?: (value: number) => void
}

export function Sneaker({ colorway, explode, onBakeProgress }: SneakerProps) {
  const parts = (partsCache ??= (() => {
    const p = makeParts()
    seedAO(p)
    return p
  })())
  const mats = (matsCache ??= makeMaterials())

  /* Occlusion is baked across frames so the preloader can report real progress
     instead of a fake timer, and so a 60k-vertex bake never locks the tab. */
  const bake = useRef<Generator<number, void, unknown> | null>(null)
  const baked = useRef(false)
  if (!baked.current && !bake.current) bake.current = bakeAO(parts)

  const soleRef = useRef<THREE.Group>(null!)
  const foamRef = useRef<THREE.Group>(null!)
  const bodyRef = useRef<THREE.Group>(null!)
  const laceRef = useRef<THREE.Group>(null!)

  const goal = useRef({
    upper: new THREE.Color(),
    collar: new THREE.Color(),
    tongue: new THREE.Color(),
    outsole: new THREE.Color(),
    overlay: new THREE.Color(),
    bars: new THREE.Color(),
    plate: new THREE.Color(),
    lace: new THREE.Color(),
    footbed: new THREE.Color(),
    tab: new THREE.Color(),
    midLow: new THREE.Color(),
    midMid: new THREE.Color(),
    midHigh: new THREE.Color(),
    sheen: new THREE.Color(),
    sheenCollar: new THREE.Color(),
  })

  const explodeRef = useRef(0)

  useLayoutEffect(() => {
    const g = goal.current
    g.upper.set(colorway.upper)
    g.collar.set(colorway.collar)
    g.tongue.set(colorway.upper)
    g.outsole.set(colorway.outsole)
    g.overlay.set(colorway.overlay)
    g.bars.set(colorway.bars)
    g.plate.set(colorway.plate)
    g.lace.set(colorway.lace)
    g.footbed.set(colorway.overlay).multiplyScalar(0.5)
    g.tab.set(colorway.accent)
    g.midLow.set(colorway.midsoleLow)
    g.midMid.set(colorway.midsoleMid)
    g.midHigh.set(colorway.midsoleHigh)
    g.sheen.set(colorway.sheenTint)
    g.sheenCollar.set(colorway.sheenTint).lerp(new THREE.Color('#ffffff'), 0.4)
    // Sheen sells the yarn, but it tints everything it touches — past ~0.6 the
    // tint stops reading as a highlight and becomes the upper's colour.
    mats.upper.sheen = colorway.sheen * 0.6
    mats.tongue.sheen = colorway.sheen * 0.5
  }, [colorway, mats])

  // Snap on first paint so the intro doesn't fade in from the default palette.
  useEffect(() => {
    const g = goal.current
    mats.upper.color.copy(g.upper)
    mats.collar.color.copy(g.collar)
    mats.tongue.color.copy(g.tongue)
    mats.outsole.color.copy(g.outsole)
    mats.overlay.color.copy(g.overlay)
    mats.bars.color.copy(g.bars)
    mats.plate.color.copy(g.plate)
    mats.lace.color.copy(g.lace)
    mats.footbed.color.copy(g.footbed)
    mats.tab.color.copy(g.tab)
    mats.upper.sheenColor.copy(g.sheen)
    mats.tongue.sheenColor.copy(g.sheen)
    mats.collar.sheenColor.copy(g.sheenCollar)
    mats.midsole.userData.low.copy(g.midLow)
    mats.midsole.userData.mid.copy(g.midMid)
    mats.midsole.userData.high.copy(g.midHigh)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useFrame((_state, dt) => {
    if (bake.current) {
      // Spend a fixed slice of the frame, however many chunks that buys. Keeps
      // the preloader animating at the same rate on any hardware.
      const t0 = performance.now()
      let step = bake.current.next()
      while (!step.done && performance.now() - t0 < 12) step = bake.current.next()

      if (step.done) {
        bake.current = null
        baked.current = true
        onBakeProgress?.(1)
      } else {
        onBakeProgress?.(step.value as number)
      }
    }

    const k = 1 - Math.exp(-7 * Math.min(dt, 0.1))
    const g = goal.current

    mats.upper.color.lerp(g.upper, k)
    mats.collar.color.lerp(g.collar, k)
    mats.tongue.color.lerp(g.tongue, k)
    mats.outsole.color.lerp(g.outsole, k)
    mats.overlay.color.lerp(g.overlay, k)
    mats.bars.color.lerp(g.bars, k)
    mats.plate.color.lerp(g.plate, k)
    mats.lace.color.lerp(g.lace, k)
    mats.footbed.color.lerp(g.footbed, k)
    mats.tab.color.lerp(g.tab, k)
    mats.upper.sheenColor.lerp(g.sheen, k)
    mats.tongue.sheenColor.lerp(g.sheen, k)
    mats.collar.sheenColor.lerp(g.sheenCollar, k)
    mats.midsole.userData.low.lerp(g.midLow, k)
    mats.midsole.userData.mid.lerp(g.midMid, k)
    mats.midsole.userData.high.lerp(g.midHigh, k)

    const e = THREE.MathUtils.damp(explodeRef.current, explode, 4, Math.min(dt, 0.1))
    explodeRef.current = e
    soleRef.current.position.y = EXPLODE.outsole * e
    foamRef.current.position.y = EXPLODE.midsole * e
    bodyRef.current.position.y = EXPLODE.body * e
    laceRef.current.position.y = EXPLODE.lace * e
    // Layers drift apart along the length too — reads less like a lift.
    soleRef.current.position.x = 0.04 * e
    laceRef.current.position.x = -0.05 * e
  })

  return (
    // Origin sits at the middle of the shoe so every rotation feels centred.
    // Everything casts and receives: the laces have to shadow the tongue and
    // the bars have to shadow the upper, or they sit on it like stickers.
    <group position={[0, -0.18, 0]}>
      <group ref={soleRef}>
        <mesh geometry={parts.outsole} material={mats.outsole} castShadow receiveShadow />
      </group>

      <group ref={foamRef}>
        <mesh geometry={parts.midsole} material={mats.midsole} castShadow receiveShadow />
        <mesh geometry={parts.plate} material={mats.plate} castShadow receiveShadow />
      </group>

      <group ref={bodyRef}>
        <mesh geometry={parts.upper} material={mats.upper} castShadow receiveShadow />
        <mesh geometry={parts.lining} material={mats.lining} />
        <mesh geometry={parts.footbed} material={mats.footbed} receiveShadow />
        <mesh geometry={parts.collar} material={mats.collar} castShadow receiveShadow />
        <mesh geometry={parts.bars} material={mats.bars} castShadow receiveShadow />
        <mesh geometry={parts.heelClip} material={mats.overlay} castShadow receiveShadow />
        <mesh geometry={parts.toeCap} material={mats.overlay} castShadow receiveShadow />
        <mesh geometry={parts.stitching} material={mats.thread} castShadow />
        <mesh geometry={parts.pullTab} material={mats.tab} castShadow receiveShadow />
      </group>

      <group ref={laceRef}>
        <mesh geometry={parts.tongue} material={mats.tongue} castShadow receiveShadow />
        <mesh geometry={parts.laces} material={mats.lace} castShadow receiveShadow />
      </group>
    </group>
  )
}
