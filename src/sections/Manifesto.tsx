import { Eyebrow, Split } from '../lib/Split'

export function Manifesto() {
  return (
    <section id="manifesto" className="manifesto">
      <div className="manifesto__inner">
        <Eyebrow index="02">THE CASE</Eyebrow>

        <h2 className="h-display" data-reveal>
          <Split text={'We stopped\ndesigning shoes\nfor photographs.'} />
        </h2>

        <div className="manifesto__cols" data-reveal>
          <p>
            A studio photograph is a lie of omission. It shows you three quarters of an object and
            asks you to imagine the rest. You cannot see how the collar folds, whether the heel clip
            actually wraps, how thick the foam really is under the arch.
          </p>
          <p>
            So we stopped shipping photographs. What you are turning over is the production model —
            the same last, the same stack heights, the same five-station lacing. If it is not on the
            shoe, it is not on this page.
          </p>
        </div>

        <ul className="manifesto__facts" data-reveal>
          <li>
            <b data-count="12">0</b>
            <span>components, every one visible</span>
          </li>
          <li>
            <b data-count="0">0</b>
            <span>photographs on this site</span>
          </li>
          <li>
            <b data-count="30">0</b>
            <span>days to change your mind</span>
          </li>
        </ul>
      </div>
    </section>
  )
}
