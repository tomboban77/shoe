import { Eyebrow, Split } from '../lib/Split'
import { HOTSPOTS } from '../data/hotspots'

export function Anatomy({ active, progress }: { active: number; progress: number }) {
  return (
    <section id="anatomy" className="anatomy">
      <div className="anatomy__stick">
        <div className="anatomy__head">
          <Eyebrow index="03">ANATOMY</Eyebrow>
          <h2 className="h-display h-display--sm" data-reveal>
            <Split text={'Thirteen parts.\nOne system.'} />
          </h2>
        </div>

        <ol className="anatomy__list">
          {HOTSPOTS.map((h, i) => (
            <li key={h.id} className={i === active ? 'is-on' : ''}>
              <span className="anatomy__n">{String(i + 1).padStart(2, '0')}</span>
              <span className="anatomy__body">
                <strong>{h.label}</strong>
                <em>{h.note}</em>
              </span>
            </li>
          ))}
        </ol>

        <div className="anatomy__meter">
          <span className="anatomy__meter-l">Rotation</span>
          <div className="anatomy__meter-bar">
            <i style={{ transform: `scaleY(${progress})` }} />
          </div>
          <span className="anatomy__meter-v">{Math.round(progress * 360)}°</span>
        </div>

        <p className="anatomy__hint">
          {progress > 0.32 && progress < 0.88 ? 'Layers separated' : 'Assembled'}
        </p>
      </div>
    </section>
  )
}
