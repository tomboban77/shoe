import { Suspense, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Html, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { Sneaker } from './Sneaker'
import { ANCHORS } from './sneaker/build'
import { pointer, target } from './pose'
import type { Colorway } from '../data/colorways'

/* ------------------------------------------------------------------ *
 * light disc — the plinth the shoe floats above
 * ------------------------------------------------------------------ */

const DISC_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const DISC_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    // A thin rim, not a racetrack — anything fatter sweeps across body copy.
    float ring = smoothstep(1.0, 0.95, r) * smoothstep(0.86, 0.94, r);
    float halo = pow(max(0.0, 1.0 - r), 3.5) * 0.12;
    float a = (ring * 0.7 + halo) * uOpacity;
    if (a < 0.002) discard;
    gl_FragColor = vec4(uColor * a, a);
  }
`

function LightDisc({ color }: { color: string }) {
  const mat = useRef<THREE.ShaderMaterial>(null!)
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: 1 },
    }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  )

  const goal = useMemo(() => new THREE.Color(color), [color])

  useFrame((state, dt) => {
    const k = 1 - Math.exp(-6 * Math.min(dt, 0.1))
    uniforms.uColor.value.lerp(goal, k)
    const pulse = 0.86 + Math.sin(state.clock.elapsedTime * 0.9) * 0.14
    uniforms.uOpacity.value = THREE.MathUtils.damp(
      uniforms.uOpacity.value,
      target.glow * target.fade * pulse,
      5,
      Math.min(dt, 0.1),
    )
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.24, 0]} renderOrder={-1}>
      <planeGeometry args={[1.12, 1.12]} />
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        vertexShader={DISC_VERT}
        fragmentShader={DISC_FRAG}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  )
}

/* ------------------------------------------------------------------ *
 * hotspots
 * ------------------------------------------------------------------ */

export interface Hotspot {
  id: string
  label: string
  note: string
  at: [number, number, number]
}

export const HOTSPOTS: Hotspot[] = [
  {
    id: 'collar',
    label: 'Collar',
    note: 'Memory-foam roll, 26 mm at the malleolus.',
    at: [ANCHORS.collar.x, ANCHORS.collar.y, ANCHORS.collar.z],
  },
  {
    id: 'lacing',
    label: 'Lacing',
    note: 'Five-station cross, floating throat.',
    at: [ANCHORS.laces.x, ANCHORS.laces.y, ANCHORS.laces.z],
  },
  {
    id: 'bars',
    label: 'Side bars',
    note: 'Three bonded bars rake back and carry the midfoot load.',
    at: [ANCHORS.bars.x, ANCHORS.bars.y, ANCHORS.bars.z],
  },
  {
    id: 'foam',
    label: 'Foam & plate',
    note: '34 mm heel, 22 mm forefoot. Carbon edge at 12 mm.',
    at: [ANCHORS.midsole.x, ANCHORS.midsole.y, ANCHORS.midsole.z],
  },
  {
    id: 'rubber',
    label: 'Outsole',
    note: 'Two pods, 2.1 mm chevron lugs. Bare foam at the arch.',
    at: [ANCHORS.outsole.x, ANCHORS.outsole.y, ANCHORS.outsole.z],
  },
  {
    id: 'toe',
    label: 'Toe cap',
    note: 'Fused TPU film, no stitching to abrade.',
    at: [ANCHORS.toe.x, ANCHORS.toe.y, ANCHORS.toe.z],
  },
]

function Hotspots({ active }: { active: number }) {
  return (
    <group position={[0, -0.2, 0]}>
      {HOTSPOTS.map((h, i) => (
        <Html
          key={h.id}
          position={h.at}
          zIndexRange={[30, 20]}
          className={`hotspot ${i === active ? 'is-on' : ''}`}
          wrapperClass="hotspot-wrap"
        >
          <span className="hotspot__dot" />
          <span className="hotspot__card">
            <span className="hotspot__label">{h.label}</span>
            <span className="hotspot__note">{h.note}</span>
          </span>
        </Html>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * rig — reads the shared pose, damps, applies
 * ------------------------------------------------------------------ */

function Rig({
  colorway,
  explode,
  hotspot,
  showHotspots,
  onBakeProgress,
}: {
  colorway: Colorway
  explode: number
  hotspot: number
  showHotspots: boolean
  onBakeProgress: (v: number) => void
}) {
  const rig = useRef<THREE.Group>(null!)
  const tilt = useRef<THREE.Group>(null!)
  const shadow = useRef<THREE.Group>(null!)
  const sun = useRef<THREE.DirectionalLight>(null!)
  const sunTarget = useRef<THREE.Object3D>(null!)
  const { viewport } = useThree()

  // A DirectionalLight's target defaults to the world origin, not its parent's.
  // Without this the key would swing off the shoe the moment a section moved it.
  useLayoutEffect(() => {
    sun.current.target = sunTarget.current
  }, [])

  const state = useRef({ x: 0, y: 0, z: 0, rx: 0, ry: -0.62, rz: 0.1, s: 1, px: 0, py: 0 })

  useFrame((frame, delta) => {
    const dt = Math.min(delta, 0.1)
    const s = state.current

    // Idle turntable folds straight into the target, so the next section's pose
    // overwrites it absolutely instead of inheriting an ever-growing drift.
    target.ry += target.spin * dt

    // Pose x/y are fractions of the half-viewport, so framing survives any aspect.
    const halfW = viewport.width * 0.5
    const halfH = viewport.height * 0.5
    s.px = THREE.MathUtils.damp(s.px, pointer.x, 3, dt)
    s.py = THREE.MathUtils.damp(s.py, pointer.y, 3, dt)

    // Portrait has no room for a shoe beside a column of text, so the whole
    // choreography collapses into a smaller object floating above the copy.
    const portrait = viewport.width < viewport.height * 0.92
    const px = portrait ? target.x * 0.2 : target.x
    const py = portrait ? target.y * 0.4 + 0.3 : target.y
    const ps = portrait ? 0.94 : 1

    s.x = THREE.MathUtils.damp(s.x, px * halfW, 3.4, dt)
    s.y = THREE.MathUtils.damp(s.y, py * halfH, 3.4, dt)
    s.z = THREE.MathUtils.damp(s.z, target.z, 3.4, dt)
    s.rx = THREE.MathUtils.damp(s.rx, target.rx, 3.6, dt)
    s.ry = THREE.MathUtils.damp(s.ry, target.ry, 3.6, dt)
    s.rz = THREE.MathUtils.damp(s.rz, target.rz, 3.6, dt)

    const fit = Math.min(viewport.width * 0.62, viewport.height * 1.15)
    s.s = THREE.MathUtils.damp(s.s, fit * target.scale * ps, 3.4, dt)

    const t = frame.clock.elapsedTime
    const bob = Math.sin(t * 0.62) * 0.022 + Math.sin(t * 0.27) * 0.012

    rig.current.position.set(s.x + s.px * halfW * 0.05, s.y + bob, s.z)
    rig.current.scale.setScalar(s.s)

    tilt.current.rotation.set(
      s.rx - s.py * 0.14 + Math.sin(t * 0.44) * 0.014,
      s.ry + s.px * 0.2,
      s.rz + Math.sin(t * 0.35) * 0.01,
    )

    shadow.current.position.y = -0.25 - bob * 0.4

    // Shadow frustum values are world units even though the light rides inside
    // the scaled rig, so they have to track the section's scale by hand — fixed
    // bounds would clip the shoe on the big poses and waste half the map on the
    // small ones.
    const cam = sun.current.shadow.camera
    const half = 0.78 * s.s
    if (Math.abs(cam.right - half) > 0.002) {
      cam.left = -half
      cam.right = half
      cam.top = half
      cam.bottom = -half
      cam.near = 3.2 * s.s
      cam.far = 6.6 * s.s
      cam.updateProjectionMatrix()
    }
  })

  return (
    <group ref={rig}>
      <group ref={tilt}>
        <Sneaker colorway={colorway} explode={explode} onBakeProgress={onBakeProgress} />
        {showHotspots && <Hotspots active={hotspot} />}
      </group>

      {/* Shadow caster rides inside the rig but outside the tilt: it tracks the
          shoe's position and scale, but does not spin with it, so the key stays
          put as the shoe turns. */}
      <object3D ref={sunTarget} />
      <directionalLight
        ref={sun}
        castShadow
        position={[2.2, 3.4, 2.6]}
        intensity={1.5}
        color="#fff6ef"
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.004}
      />

      <group ref={shadow}>
        <ContactShadows
          position={[0, 0, 0]}
          opacity={0.66}
          scale={1.8}
          blur={2.1}
          far={1.1}
          resolution={512}
          color="#000000"
        />
      </group>

      <LightDisc color={colorway.accent} />
    </group>
  )
}

/* ------------------------------------------------------------------ *
 * canvas
 * ------------------------------------------------------------------ */

export interface StageProps {
  colorway: Colorway
  explode: number
  hotspot: number
  showHotspots: boolean
  booted: boolean
  onReady: () => void
  onBakeProgress: (v: number) => void
}

export function Stage({
  colorway,
  explode,
  hotspot,
  showHotspots,
  booted,
  onReady,
  onBakeProgress,
}: StageProps) {
  return (
    <div className={`stage ${booted ? 'is-on' : ''}`} aria-hidden="true">
      <Canvas
        shadows="soft"
        dpr={[1, 1.75]}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: false,
        }}
        camera={{ position: [0, 0, 5.4], fov: 30, near: 0.1, far: 40 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.08
          requestAnimationFrame(onReady)
        }}
      >
        <Suspense fallback={null}>
          <Rig
            colorway={colorway}
            explode={explode}
            hotspot={hotspot}
            showHotspots={showHotspots}
            onBakeProgress={onBakeProgress}
          />

          {/* Keep the ember strictly a rim. Pushed any harder it stops being a
              light and starts being the shoe's colour. */}
          <ambientLight intensity={0.22} />
          <directionalLight position={[3.5, 5, 4]} intensity={2.4} color="#fff6ef" />
          <directionalLight position={[-4.5, 2, -3.5]} intensity={0.8} color="#ff7a3c" />
          <directionalLight position={[-2, 3, 3]} intensity={0.7} color="#dfe6f5" />
          <directionalLight position={[0, -3.5, 2.5]} intensity={0.4} color="#8ba8de" />

          {/* A small studio, baked once. Long strips give the shoe its streaked
              specular — the single biggest tell between "rendered" and "shot". */}
          <Environment resolution={256} frames={1}>
            <color attach="background" args={['#07070a']} />
            <Lightformer intensity={3.4} position={[0, 4.5, 1.5]} scale={[9, 6, 1]} />
            <Lightformer intensity={2.6} position={[-4.5, 1.2, 1]} scale={[0.9, 14, 1]} />
            <Lightformer intensity={2.0} position={[4.5, 0.4, -0.5]} scale={[0.6, 14, 1]} />
            <Lightformer intensity={1.4} position={[2.6, 2.4, 3]} scale={[3, 3, 1]} />
            <Lightformer
              intensity={2.3}
              color="#ff6a2a"
              position={[-3, 1.6, -4.5]}
              scale={[7, 4, 1]}
            />
            <Lightformer
              intensity={0.9}
              color="#7f9dd9"
              position={[0, -4, 3]}
              scale={[9, 4, 1]}
            />
            <Lightformer form="ring" intensity={5} position={[3.2, 3, 2]} scale={1.6} />
          </Environment>
        </Suspense>
      </Canvas>
    </div>
  )
}
