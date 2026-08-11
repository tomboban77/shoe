import { Eyebrow, Split } from '../lib/Split'
import {
  BAR_PATHS,
  MIDSOLE_LINE,
  OUTSOLE_LINE,
  SILHOUETTE,
  STACK_MARKS,
  TOPLINE,
} from '../lib/blueprint'

const METRICS = [
  { v: 212, unit: 'g', dp: 0, k: 'Mass', note: 'US 9, single shoe, laced' },
  { v: 34, unit: 'mm', dp: 0, k: 'Heel stack', note: 'Measured to the footbed' },
  { v: 12, unit: 'mm', dp: 0, k: 'Drop', note: 'Heel minus forefoot' },
  { v: 84, unit: '%', dp: 0, k: 'Energy return', note: 'ASTM F1976, 25 °C' },
  { v: 1200, unit: 'km', dp: 0, k: 'Tested to', note: 'Before 10% foam loss' },
  { v: 2.1, unit: 'mm', dp: 1, k: 'Lug depth', note: 'Chevron, road compound' },
]

export function Tech() {
  return (
    <section id="tech" className="tech">
      <div className="tech__inner">
        <div className="tech__head">
          <Eyebrow index="05">NUMBERS</Eyebrow>
          <h2 className="h-display h-display--sm" data-reveal>
            <Split text={'Measured,\nnot claimed.'} />
          </h2>
          <p className="tech__lede" data-reveal>
            Every figure below comes off a test rig, not a marketing deck. The drawing is plotted
            from the same curve set that generates the shoe you have been turning.
          </p>
        </div>

        <figure className="blueprint" data-reveal>
          <svg viewBox="-4 -3 108 54" role="img" aria-label="Technical side profile of the AXIOM-9">
            <defs>
              <linearGradient id="bpFade" x1="0" x2="1">
                <stop offset="0" stopColor="currentColor" stopOpacity="0.15" />
                <stop offset="0.5" stopColor="currentColor" stopOpacity="0.5" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0.15" />
              </linearGradient>
            </defs>

            <g className="blueprint__grid">
              {Array.from({ length: 11 }, (_, i) => (
                <line key={`v${i}`} x1={i * 10} y1={-2} x2={i * 10} y2={48} />
              ))}
              {Array.from({ length: 6 }, (_, i) => (
                <line key={`h${i}`} x1={-3} y1={i * 10 - 2} x2={103} y2={i * 10 - 2} />
              ))}
            </g>

            <path className="bp bp--fill" d={SILHOUETTE} />
            <path className="bp bp--outline draw" d={SILHOUETTE} pathLength={1} />
            <path className="bp bp--thin draw" d={MIDSOLE_LINE} pathLength={1} style={{ animationDelay: '.35s' }} />
            <path className="bp bp--thin draw" d={OUTSOLE_LINE} pathLength={1} style={{ animationDelay: '.5s' }} />
            <path className="bp bp--accent draw" d={TOPLINE} pathLength={1} style={{ animationDelay: '.65s' }} />
            {BAR_PATHS.map((d, i) => (
              <path
                className="bp bp--bar"
                key={i}
                d={d}
                style={{ animationDelay: `${1.3 + i * 0.1}s` }}
              />
            ))}

            {STACK_MARKS.map((m, i) => (
              <g className="bp__mark" key={m.label} style={{ animationDelay: `${0.9 + i * 0.12}s` }}>
                <line x1={m.x} y1={m.y0} x2={m.x} y2={m.y1} />
                <text x={m.x} y={Number(m.y1) - 2} textAnchor="middle">
                  {m.label}
                </text>
              </g>
            ))}

            <line className="bp__axis" x1="0" y1="50" x2="100" y2="50" stroke="url(#bpFade)" />
            <text className="bp__axis-l" x="50" y="53" textAnchor="middle">
              LAST 9 · 268 MM
            </text>
          </svg>
        </figure>

        <dl className="tech__grid">
          {METRICS.map((m, i) => (
            <div className="metric" key={m.k} data-reveal style={{ transitionDelay: `${i * 60}ms` }}>
              <dt>{m.k}</dt>
              <dd>
                <b data-count={m.v} data-decimals={m.dp}>
                  0
                </b>
                <i>{m.unit}</i>
              </dd>
              <p>{m.note}</p>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
