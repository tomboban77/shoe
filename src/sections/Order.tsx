import { Split } from '../lib/Split'
import type { Colorway } from '../data/colorways'

const FOOT = [
  { t: 'Shop', l: ['Road', 'Trail', 'Lifestyle', 'Archive', 'Gift card'] },
  { t: 'Support', l: ['Sizing', 'Returns', 'Repairs', 'Warranty', 'Contact'] },
  { t: 'Studio', l: ['Our last', 'Materials', 'Factory', 'Press', 'Careers'] },
]

export function Order({ colorway }: { colorway: Colorway }) {
  return (
    <section id="order" className="order">
      <div className="order__inner">
        <p className="order__eyebrow" data-reveal>
          <span className="dot" />
          AVAILABLE NOW · {colorway.name.toUpperCase()} · {colorway.sku}
        </p>

        <h2 className="order__h" data-reveal>
          <Split text={'Take it for\nthirty days.'} />
        </h2>

        <p className="order__lede" data-reveal>
          Run in them. Get them wet. If they are not the best shoe you own, send them back and we
          will pay the postage.
        </p>

        <div className="order__cta" data-reveal>
          <button className="btn btn--fill btn--big" data-cursor="grow" data-cursor-label="Reserve">
            <span>Reserve a pair — ${colorway.price}</span>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
          <span className="order__note">Ships 14 March · Limited to 400 pairs</span>
        </div>
      </div>

      <footer className="foot">
        <div className="foot__brand">
          <span className="foot__mark">KINETIK</span>
          <p>Atelier of motion. Tochigi &amp; Lisbon.</p>
        </div>

        {FOOT.map((c) => (
          <nav className="foot__col" key={c.t}>
            <h4>{c.t}</h4>
            {c.l.map((l) => (
              <a href="#" key={l} onClick={(e) => e.preventDefault()}>
                {l}
              </a>
            ))}
          </nav>
        ))}

        <div className="foot__end">
          <span>© 2026 Kinetik Atelier</span>
          <span>Every pixel of the shoe rendered live · 0 photographs</span>
        </div>
      </footer>
    </section>
  )
}
