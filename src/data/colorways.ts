export interface Colorway {
  id: string
  name: string
  sku: string
  tagline: string
  price: number
  /** Chip gradient shown in the UI. */
  chip: [string, string]
  accent: string
  upper: string
  /** Heel clip and toe bumper. */
  overlay: string
  /** The three side bars. */
  bars: string
  /** Three-stop gradient up the foam stack: ground -> midway -> footbed. */
  midsoleLow: string
  midsoleMid: string
  midsoleHigh: string
  /** Exposed carbon edge through the foam. */
  plate: string
  outsole: string
  lace: string
  collar: string
  /** Fuzz on the knit — differs per yarn. */
  sheen: number
  /** Tint of that fuzz. This is what keeps a dark upper from going flat grey. */
  sheenTint: string
}

export const COLORWAYS: Colorway[] = [
  {
    id: 'solar',
    name: 'Solar Obsidian',
    sku: 'AX9–001',
    tagline: 'Black yarn shot with copper. The stack fades like heat off tarmac.',
    price: 285,
    chip: ['#1b1e2a', '#ff3d00'],
    accent: '#ff5a1f',
    upper: '#191c26',
    overlay: '#0b0d13',
    bars: '#fbf7ef',
    midsoleLow: '#ff3300',
    midsoleMid: '#ff8c2e',
    midsoleHigh: '#efe4d4',
    plate: '#07080b',
    outsole: '#101219',
    lace: '#14161e',
    collar: '#242835',
    sheen: 0.85,
    sheenTint: '#ff9a5c',
  },
  {
    id: 'jade',
    name: 'Jade Circuit',
    sku: 'AX9–014',
    tagline: 'Deep pine knit over a mint stack. Built for wet spring mornings.',
    price: 285,
    chip: ['#0d2321', '#00d4ae'],
    accent: '#00d9b2',
    upper: '#0e2422',
    overlay: '#051210',
    bars: '#eafff8',
    midsoleLow: '#00b895',
    midsoleMid: '#6cdcc4',
    midsoleHigh: '#e2f3ed',
    plate: '#04100e',
    outsole: '#081512',
    lace: '#0a1c1a',
    collar: '#17332f',
    sheen: 0.8,
    sheenTint: '#5fe8c8',
  },
  {
    id: 'violet',
    name: 'Ultra Violet',
    sku: 'AX9–022',
    tagline: 'Indigo yarn with a violet bloom in the foam. Limited to 200 pairs.',
    price: 310,
    chip: ['#1a1230', '#8b5cff'],
    accent: '#9061ff',
    upper: '#1a1330',
    overlay: '#0c0819',
    bars: '#f3ecff',
    midsoleLow: '#6d2bff',
    midsoleMid: '#ab8bf5',
    midsoleHigh: '#e8e1f2',
    plate: '#08050f',
    outsole: '#0e0a1c',
    lace: '#150f28',
    collar: '#251a45',
    sheen: 0.9,
    sheenTint: '#a583ff',
  },
  {
    id: 'bone',
    name: 'Bone Protocol',
    sku: 'AX9–037',
    tagline: 'Undyed yarn, undyed foam. Nothing hidden, nothing added.',
    price: 285,
    chip: ['#e8e1d2', '#ffffff'],
    accent: '#c8b38a',
    upper: '#e7e0d1',
    overlay: '#15161b',
    bars: '#16171c',
    midsoleLow: '#9c9080',
    midsoleMid: '#ddd4c4',
    midsoleHigh: '#f7f2e9',
    plate: '#101116',
    outsole: '#21222a',
    lace: '#efe9dc',
    collar: '#f2ece0',
    sheen: 0.65,
    sheenTint: '#fff8e8',
  },
  {
    id: 'crimson',
    name: 'Crimson Rite',
    sku: 'AX9–048',
    tagline: 'Oxblood knit, waxed clip, a stack that goes hot at the ground.',
    price: 299,
    chip: ['#2b0d12', '#e8384f'],
    accent: '#e8384f',
    upper: '#2c0e13',
    overlay: '#170406',
    bars: '#f6e7d6',
    midsoleLow: '#c81032',
    midsoleMid: '#f07a86',
    midsoleHigh: '#f2e3df',
    plate: '#120306',
    outsole: '#1a060a',
    lace: '#24090e',
    collar: '#3d151c',
    sheen: 0.8,
    sheenTint: '#ff7a86',
  },
  {
    id: 'steel',
    name: 'Arctic Steel',
    sku: 'AX9–055',
    tagline: 'Cold grey yarn with a glacier fade. High-sheen, high-visibility.',
    price: 295,
    chip: ['#c3ccd8', '#5b8fc9'],
    accent: '#6fa4dd',
    upper: '#c2ccd8',
    overlay: '#131820',
    bars: '#121821',
    midsoleLow: '#3f6f9e',
    midsoleMid: '#a4c4de',
    midsoleHigh: '#f0f4f8',
    plate: '#0d1219',
    outsole: '#1b2230',
    lace: '#d3dbe4',
    collar: '#dbe3ec',
    sheen: 0.95,
    sheenTint: '#eaf3ff',
  },
]
