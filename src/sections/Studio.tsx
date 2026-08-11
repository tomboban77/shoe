import { useState } from 'react'
import { Eyebrow, Split } from '../lib/Split'
import { COLORWAYS, type Colorway } from '../data/colorways'

const SIZES = ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '12', '13']

export function Studio({
  colorway,
  index,
  onPick,
}: {
  colorway: Colorway
  index: number
  onPick: (i: number) => void
}) {
  const [size, setSize] = useState('9')
  const [added, setAdded] = useState(false)

  return (
    <section id="studio" className="studio">
      <div className="studio__panel">
        <Eyebrow index="04">STUDIO</Eyebrow>

        <h2 className="h-display h-display--sm" data-reveal>
          <Split text={'Pick a yarn.'} />
        </h2>

        <div className="studio__meta" data-reveal>
          <div className="studio__name" key={colorway.id}>
            <h3>{colorway.name}</h3>
            <p>{colorway.tagline}</p>
          </div>
          <div className="studio__sku">
            <span>{colorway.sku}</span>
            <b>${colorway.price}</b>
          </div>
        </div>

        <div className="studio__swatches" data-reveal>
          {COLORWAYS.map((c, i) => (
            <button
              key={c.id}
              className={`swatch ${i === index ? 'is-on' : ''}`}
              onClick={() => onPick(i)}
              aria-label={c.name}
              aria-pressed={i === index}
              data-cursor="grow"
              data-cursor-label={c.name}
            >
              <span
                className="swatch__chip"
                style={{ background: `linear-gradient(140deg, ${c.chip[0]} 0 48%, ${c.chip[1]} 52% 100%)` }}
              />
              <span className="swatch__name">{c.name}</span>
            </button>
          ))}
        </div>

        <div className="studio__sizes" data-reveal>
          <div className="studio__sizes-head">
            <span>UK / US Men</span>
            <a href="#" onClick={(e) => e.preventDefault()}>
              Size guide
            </a>
          </div>
          <div className="studio__sizes-grid">
            {SIZES.map((s) => (
              <button
                key={s}
                className={`size ${s === size ? 'is-on' : ''}`}
                onClick={() => setSize(s)}
                aria-pressed={s === size}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="studio__buy" data-reveal>
          <button
            className={`btn btn--fill btn--wide ${added ? 'is-added' : ''}`}
            data-cursor="grow"
            onClick={() => {
              setAdded(true)
              setTimeout(() => setAdded(false), 2200)
            }}
          >
            <span>{added ? `${colorway.name} · UK ${size} added` : `Add to bag — $${colorway.price}`}</span>
          </button>
          <p className="studio__terms">
            Free returns for 30 days, worn or unworn. Ships in 2 working days.
          </p>
        </div>
      </div>
    </section>
  )
}
