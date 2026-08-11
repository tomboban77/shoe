import { Eyebrow, Split } from '../lib/Split'

const STEPS = [
  { n: '01', t: 'Yarn', d: 'Recycled polyamide is spun to three deniers on one cone, so the knit changes density without changing thread.' },
  { n: '02', t: 'Knit', d: 'A single 41-minute pass on a flat-bed machine. The collar, throat and toe box come off the bed already shaped.' },
  { n: '03', t: 'Foam', d: 'EVA is soaked in supercritical nitrogen, then released. The pressure drop foams it from the inside out.' },
  { n: '04', t: 'Press', d: 'Upper, plate, foam and rubber are cold-cemented under 4 tonnes for 90 seconds. No stitching below the topline.' },
]

export function Craft() {
  return (
    <section id="craft" className="craft">
      <div className="craft__inner">
        <div className="craft__lede">
          <Eyebrow index="06">CRAFT</Eyebrow>
          <h2 className="h-display h-display--sm" data-reveal>
            <Split text={'Knit in one\npiece, in\nTochigi.'} />
          </h2>
          <p data-reveal>
            Four operations, one building, eleven people. The shorter the chain, the fewer places a
            shoe can quietly get worse.
          </p>
        </div>

        <ol className="craft__steps">
          {STEPS.map((s, i) => (
            <li key={s.n} data-reveal style={{ transitionDelay: `${i * 80}ms` }}>
              <span className="craft__n">{s.n}</span>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </li>
          ))}
        </ol>

        <figure className="craft__quote" data-reveal>
          <blockquote>
            “If you have to explain a seam, you should have removed the seam.”
          </blockquote>
          <figcaption>Mika Aoyama · Head of Last Development</figcaption>
        </figure>
      </div>
    </section>
  )
}
