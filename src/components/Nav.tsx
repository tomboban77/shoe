import { useState } from 'react'
import { scrollTo } from '../lib/scroll'

const LINKS = [
  { label: 'Anatomy', href: '#anatomy' },
  { label: 'Studio', href: '#studio' },
  { label: 'Numbers', href: '#tech' },
  { label: 'The Line', href: '#collection' },
]

export function Nav({ shifted, section }: { shifted: boolean; section: string }) {
  const [open, setOpen] = useState(false)

  const go = (href: string) => {
    setOpen(false)
    scrollTo(href)
  }

  return (
    <header className={`nav ${shifted ? 'is-shifted' : ''} ${open ? 'is-open' : ''}`}>
      <a
        className="nav__mark"
        href="#hero"
        onClick={(e) => {
          e.preventDefault()
          go('#hero')
        }}
        data-cursor="grow"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 4v16M6 12l9-8M6 12l10 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span>KINETIK</span>
      </a>

      <nav className="nav__links">
        {LINKS.map((l) => (
          <a
            key={l.href}
            href={l.href}
            className={section === l.href.slice(1) ? 'is-here' : ''}
            onClick={(e) => {
              e.preventDefault()
              go(l.href)
            }}
            data-cursor="grow"
          >
            <span>{l.label}</span>
          </a>
        ))}
      </nav>

      <div className="nav__end">
        <span className="nav__sku">AX9 · SS26</span>
        <button className="btn btn--ghost" data-cursor="grow" onClick={() => go('#order')}>
          Reserve
        </button>
        <button
          className="nav__burger"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <i />
          <i />
        </button>
      </div>

      <div className="nav__sheet">
        {LINKS.map((l) => (
          <a
            key={l.href}
            href={l.href}
            onClick={(e) => {
              e.preventDefault()
              go(l.href)
            }}
          >
            {l.label}
          </a>
        ))}
        <a
          href="#order"
          onClick={(e) => {
            e.preventDefault()
            go('#order')
          }}
        >
          Reserve
        </a>
      </div>
    </header>
  )
}
