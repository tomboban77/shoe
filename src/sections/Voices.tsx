import { Eyebrow } from '../lib/Split'

const NOTES = [
  { q: 'The collar is the first one in years that has not opened a blister at 30 km.', a: 'R. Okonkwo', m: 'Marathon · 2:41' },
  { q: 'Foam is still measuring 91% rebound at 900 km. I have never written that sentence.', a: 'Dr. L. Vance', m: 'Biomechanics lab' },
  { q: 'I took a pair apart on the bench. Eleven parts, exactly as advertised.', a: 'J. Halloran', m: 'Cobbler, 31 years' },
  { q: 'Rotating it on the site and then holding it felt like the same object. That never happens.', a: 'S. Adeyemi', m: 'Bought Nov 2025' },
  { q: 'Zero break-in. Straight out of the box into a 20 km long run.', a: 'M. Iversen', m: 'Ultra · Trail' },
]

export function Voices() {
  return (
    <section id="voices" className="voices">
      <div className="voices__head">
        <Eyebrow index="08">FIELD NOTES</Eyebrow>
        <h2 className="h-display h-display--xs" data-reveal>
          Unpaid, unedited.
        </h2>
      </div>

      <div className="marquee" aria-hidden="false">
        {[0, 1].map((dup) => (
          <div className="marquee__group" key={dup} aria-hidden={dup === 1}>
            {NOTES.map((n) => (
              <figure className="note" key={n.a + dup}>
                <blockquote>{n.q}</blockquote>
                <figcaption>
                  <strong>{n.a}</strong>
                  <span>{n.m}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        ))}
      </div>

      <div className="voices__foot" data-reveal>
        <span>
          <b data-count="4.9" data-decimals="1">
            0
          </b>{' '}
          / 5 across <b data-count="1840">0</b> verified purchases
        </span>
      </div>
    </section>
  )
}
