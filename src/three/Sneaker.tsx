import { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  buildCollar,
  buildBars,
  buildFootbed,
  buildHeelClip,
  buildLaces,
  buildMidsole,
  buildOutsole,
  buildPlate,
  buildPullTab,
  buildToeCap,
  buildTongue,
  buildUpper,
} from './sneaker/build'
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
    collar: buildCollar(),
    tongue: buildTongue(),
    bars: buildBars(),
    heelClip: buildHeelClip(),
    toeCap: buildToeCap(),
    laces: buildLaces(),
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

  const tab = new THREE.MeshPhysicalMaterial({
    color: '#ff5a1f',
    roughness: 0.5,
    clearcoat: 0.4,
  })

  return { upper, collar, tongue, midsole, plate, outsole, overlay, bars, lace, footbed, tab }
}

export interface SneakerProps {
  colorway: Colorway
  explode: number
}

export function Sneaker({ colorway, explode }: SneakerProps) {
  const parts = (partsCache ??= makeParts())
  const mats = (matsCache ??= makeMaterials())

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
    <group position={[0, -0.18, 0]}>
      <group ref={soleRef}>
        <mesh geometry={parts.outsole} material={mats.outsole} />
      </group>

      <group ref={foamRef}>
        <mesh geometry={parts.midsole} material={mats.midsole} />
        <mesh geometry={parts.plate} material={mats.plate} />
      </group>

      <group ref={bodyRef}>
        <mesh geometry={parts.upper} material={mats.upper} />
        <mesh geometry={parts.footbed} material={mats.footbed} />
        <mesh geometry={parts.collar} material={mats.collar} />
        <mesh geometry={parts.bars} material={mats.bars} />
        <mesh geometry={parts.heelClip} material={mats.overlay} />
        <mesh geometry={parts.toeCap} material={mats.overlay} />
        <mesh geometry={parts.pullTab} material={mats.tab} />
      </group>

      <group ref={laceRef}>
        <mesh geometry={parts.tongue} material={mats.tongue} />
        <mesh geometry={parts.laces} material={mats.lace} />
      </group>
    </group>
  )
}
