/** Film grain, vignette and the fixed light wash the stage sits inside. */
export function Overlays() {
  return (
    <>
      <div className="bg" aria-hidden="true">
        <div className="bg__wash bg__wash--a" />
        <div className="bg__wash bg__wash--b" />
        <div className="bg__grid" />
      </div>
      <div className="vignette" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
    </>
  )
}

