import type { CSSProperties } from 'react'
import { Eyebrow } from '../lib/Split'
import { BAR_PATHS, MIDSOLE_LINE, OUTSOLE_LINE, SILHOUETTE, TOPLINE } from '../lib/blueprint'

const MODELS = [
  { n: '01', name: 'AXIOM-9', use: 'Road · Race', w: '212 g', drop: '12 mm', price: 285, tint: '#ff5a1f', live: true },
  { n: '02', name: 'AXIOM-9 LT', use: 'Road · Tempo', w: '186 g', drop: '8 mm', price: 265, tint: '#4c8bff', live: false },
  { n: '03', name: 'TERRAIN-4', use: 'Trail · Long', w: '278 g', drop: '6 mm', price: 320, tint: '#c9ff3d', live: false },
  { n: '04', name: 'CARBON-1', use: 'Road · Plated', w: '198 g', drop: '10 mm', price: 410, tint: '#c33c4c', live: false },
  { n: '05', name: 'BASE-0', use: 'Gym · Flat', w: '240 g', drop: '0 mm', price: 190, tint: '#cbbfa4', live: false },
  { n: '06', name: 'ARCHIVE 92', use: 'Lifestyle', w: '305 g', drop: '14 mm', price: 225, tint: '#8a8fa0', live: false },
]

export function Collection() {
  return (
    <section id="collection" className="collection">
      <div className="collection__stick">
        <div className="collection__head">
          <Eyebrow index="07">THE LINE</Eyebrow>
          <h2 className="h-display h-display--xs" data-reveal>
            Six lasts. One&nbsp;philosophy.
          </h2>
          <p className="collection__hint" data-reveal>
            <i />
            Keep scrolling — the rail moves sideways
          </p>
        </div>

        <div className="rail">
          <div className="rail__track">
            {MODELS.map((m) => (
              <article
                className={`card ${m.live ? 'is-live' : ''}`}
                key={m.n}
                style={{ '--tint': m.tint } as CSSProperties}
                data-cursor="grow"
                data-cursor-label={m.live ? 'On stage' : 'View'}
              >
                <header className="card__top">
                  <span className="card__n">{m.n}</span>
                  <span className="card__use">{m.use}</span>
                </header>

                <div className="card__art">
                  <svg viewBox="-2 -2 104 50" aria-hidden="true">
                    <path className="card__fill" d={SILHOUETTE} />
                    <path className="card__line" d={SILHOUETTE} />
                    <path className="card__hair" d={MIDSOLE_LINE} />
                    <path className="card__hair" d={OUTSOLE_LINE} />
                    <path className="card__tint" d={TOPLINE} />
                    {BAR_PATHS.map((d, i) => (
                      <path className="card__bar" key={i} d={d} />
                    ))}
                  </svg>
                  {m.live && <span className="card__badge">Live on stage</span>}
                </div>

                <h3 className="card__name">{m.name}</h3>

                <dl className="card__specs">
                  <div>
                    <dt>Mass</dt>
                    <dd>{m.w}</dd>
                  </div>
                  <div>
                    <dt>Drop</dt>
                    <dd>{m.drop}</dd>
                  </div>
                  <div>
                    <dt>From</dt>
                    <dd>${m.price}</dd>
                  </div>
                </dl>
              </article>
            ))}

            <article className="card card--end">
              <h3>
                Nothing here
                <br />
                fits?
              </h3>
              <p>We cut custom lasts in batches of forty. Join the list and we will measure you.</p>
              <button className="btn btn--line" data-cursor="grow">
                Join the list
              </button>
            </article>
          </div>
        </div>
      </div>
    </section>
  )
}
