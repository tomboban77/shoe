import { Split } from '../lib/Split'
import { scrollTo } from '../lib/scroll'

const TICKER = [
  '212 g · US 9',
  '34 mm heel stack',
  '12 mm drop',
  'supercritical foam',
  'one-piece knit',
  '84% energy return',
  '1 200 km tested',
  'carbon plate optional',
]

export function Hero() {
  return (
    <section id="hero" className="hero">
      <div className="hero__type">
        <p className="hero__eyebrow" data-reveal>
          <span className="dot" />
          SS26 · RELEASE 001 · AXIOM-9
        </p>

        <h1 className="hero__h1" data-reveal>
          <Split text={'Engineered'} />
          <span className="hero__h1-out">
            <Split text={'to disappear.'} from={1} />
          </span>
        </h1>

      </div>

      {/* Copy lives in its own row below the shoe's travel, so nothing important
          ever ends up behind the canvas. Only the headline is allowed to cross. */}
      <div className="hero__foot">
        <p className="hero__lede" data-reveal>
          A 212-gram racing silhouette with a supercritical foam stack, knitted in one piece so
          there is nothing to rub and nothing to fail. Turn it. Take it apart. Then decide.
        </p>

        <div className="hero__cta" data-reveal>
          <button
            className="btn btn--fill"
            data-cursor="grow"
            data-cursor-label="Build"
            onClick={() => scrollTo('#studio')}
          >
            <span>Configure yours</span>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
          <button className="btn btn--line" data-cursor="grow" onClick={() => scrollTo('#anatomy')}>
            Take it apart
          </button>
        </div>
      </div>

      <aside className="hero__aside" data-reveal>
        <div className="spec">
          <span className="spec__k">Upper</span>
          <span className="spec__v">Single-piece engineered knit</span>
        </div>
        <div className="spec">
          <span className="spec__k">Midsole</span>
          <span className="spec__v">Supercritical nitrogen-cured EVA</span>
        </div>
        <div className="spec">
          <span className="spec__k">Weight</span>
          <span className="spec__v">
            <b data-count="212">0</b> g
          </span>
        </div>
        <p className="hero__aside-note">
          Every surface on this page is generated live in your browser. No photographs were used.
        </p>
      </aside>

      <div className="hero__scroll">
        <span>Scroll</span>
        <i />
      </div>

      <div className="ticker" aria-hidden="true">
        <div className="ticker__track">
          {[0, 1].map((dup) => (
            <div className="ticker__group" key={dup}>
              {TICKER.map((t) => (
                <span key={t}>
                  {t}
                  <i />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
