import { ANCHORS } from '../three/sneaker/build'

/**
 * Lives here rather than beside the component that renders it: a module that
 * exports both components and plain values can't Fast Refresh, so editing
 * Stage.tsx was forcing a full reload of the whole 3D scene on every save.
 */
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
