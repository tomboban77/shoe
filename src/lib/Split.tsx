import type { CSSProperties } from 'react'

/**
 * Splits a headline into per-word masks. The reveal itself lives in CSS —
 * `[data-reveal].is-in` flips the state and each word rides in on its index.
 * Use `\n` to force a line break.
 */
export function Split({ text, from = 0 }: { text: string; from?: number }) {
  let i = from
  return (
    <>
      {text.split('\n').map((line, li) => (
        <span className="kln" key={li}>
          {line.split(' ').map((word, wi) => (
            <span className="kw" key={wi}>
              <span className="kw__i" style={{ '--i': i++ } as CSSProperties}>
                {word}
              </span>
            </span>
          ))}
        </span>
      ))}
    </>
  )
}

export function Eyebrow({ index, children }: { index: string; children: string }) {
  return (
    <p className="eyebrow" data-reveal>
      <span className="eyebrow__n">{index}</span>
      <span className="eyebrow__r" />
      <span>{children}</span>
    </p>
  )
}
