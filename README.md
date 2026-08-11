# KINETIK — AXIOM-9

A single-page footwear site where the product is a live 3D object rather than a photograph.
Front-end only: no backend, no API, no binary assets.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/
npm run preview
```

## The shoe

There is no `.glb` in this repo. The sneaker is generated at runtime from a
parametric last in [src/three/sneaker/profile.ts](src/three/sneaker/profile.ts) — a set of
Catmull-Rom curves describing footprint width, ground rocker, stack heights, upper height
and the topline opening.

Every number in that file comes off a real measurement rather than being set by eye. Size 9
is 268 mm, so 1 unit = 268 mm: a 34 mm heel stack is `0.127`, a 12 mm drop puts the forefoot
at `0.082`, the toe spring is 13 mm, and the collar peaks at 103 mm.

**The ratio that matters most is length to collar height, and it is about 2.8.** Push it past
3 and the upper flattens into a deck sitting on a hull — the stack heights underneath can be
perfectly correct and the shoe will still read as a canoe. `upperHeight` is the curve that
controls it.

[src/three/sneaker/build.ts](src/three/sneaker/build.ts) sweeps that last into twelve parts:

| part | technique |
| --- | --- |
| midsole | footprint outline swept vertically with a bulge profile; caps bridge lateral to medial at matching stations so they follow the rocker |
| outsole | the same sweep cut into two proud pods, leaving bare foam at the arch |
| carbon plate | a 1.3 mm slice of the same sweep, standing proud of the foam sidewall |
| upper | trimmed superellipse shell — vertices falling inside the topline snap onto the rim, so the collar opening is a real hole with clean edges |
| collar roll | rotation-minimising tube swept around the topline, closed-loop twist corrected |
| side bars | three tapered panels raking back as they climb from the foam line to the lace row, placed in (p, θ) so they follow the form rather than sitting on it |
| tongue, heel clip, toe bumper | padded sheets: two offset skins welded by an edge wall |
| laces | five-station cross, each strand a tube with axis-pinned frames so flat lace lies flat |

Because every part samples the same curves, they agree on the silhouette — that shared form
is what stops a procedural shoe reading as a pile of primitives.

Materials in [materials.ts](src/three/sneaker/materials.ts) are procedural too: knit loops,
chevron lugs and closed-cell foam are drawn as height fields and Sobel-filtered into normal
maps. Texture repeats are pinned against the UV scales in `build.ts` so features land at
their real size — ~1.8 mm knit loops, ~12 mm lugs. Get that wrong and the knit aliases into
corduroy stripes at any distance.

### What makes it read as an object rather than a model

Direct light and reflections were never the problem. Four absences were:

- **Baked ambient occlusion** (`ao.ts`) — the big one. Nothing darkened where two parts meet,
  so every part sat on the one below like a decal. AO is raycast against a BVH of the whole
  shoe and written to an `aAO` vertex attribute, then routed into indirect diffuse and
  specular exactly where three's own `aoMap` would go. Screen-space AO would need a post pass
  this canvas can't run (it is alpha-composited over the page so the shoe can crop a
  headline); baking is better anyway, since the shoe never deforms.
- **Self-shadowing.** The laces cast nothing on the tongue, the bars nothing on the upper.
  The shadow light rides inside the rig so its frustum tracks the section's scale.
- **Surface imperfection** (`noise.ts`) — a mathematically exact surface is the loudest CG
  tell there is. Sub-millimetre flex creases across the forefoot, slack between lace
  stations, and a slow asymmetry field so the two sides never match.
- **Thread.** A running stitch inside the topline and around the toe bumper, laid as
  individual tilted stitches. Nothing says "moulded in one piece" like no stitching.

The occlusion bake runs in chunks across frames and drives the preloader, so the percentage
on screen is a real number rather than a timer. It costs ~1.7 s of CPU for ~41 k vertices.
Three things keep it there, and the first is not optional:

- **Bound the ray.** `raycastFirst(ray, side, 0, REACH)` — unbounded, every miss walks the
  entire tree hunting a closest hit that gets discarded anyway. Leaving the `far` argument
  off made the bake roughly twenty times slower.
- **Eight rays plus a smoothing pass**, not twenty-four. Averaging each vertex with its edge
  neighbours over the existing index buffer costs two linear passes and removes the blotching
  that a low sample count leaves behind. Far cheaper than the rays it replaces.
- **Skip what can't be seen.** The lining, footbed and stitching take flat values and stay out
  of the occluder entirely.

The midsole uses a patched `MeshPhysicalMaterial` mixing **three** colours by stack height.
Two stops read as a flat wash; the third is what makes foam look cured rather than painted.
Colours live on the material, so a colourway change lerps in the shader instead of cutting.

The same curve set is re-projected to SVG in [src/lib/blueprint.ts](src/lib/blueprint.ts) for
the technical drawings — the line art on the page and the shoe on the stage are literally the
same object described two ways, side bars included.

### On the side bars

Three bars is a classic footwear device and this is KINETIK's own take on it — raked,
tapered, its own spacing — not a reproduction of another brand's registered configuration.
The page is a storefront for a fictional label with prices and an add-to-bag, which is the
context where copying a real mark stops being homage. Everything is driven by three constants
at the bottom of `profile.ts` (`BAR_BASE`, `BAR_RAKE`, `BAR_WIDTH`); change those and the 3D
panels, the blueprint and every collection card follow.

## Motion

One `<Canvas>` is fixed behind the page for the whole scroll. Sections do not own their own
renderer; they own a **pose**.

- [src/three/pose.ts](src/three/pose.ts) holds one mutable target object.
- [src/lib/scroll.ts](src/lib/scroll.ts) assigns a pose per section on ScrollTrigger enter, and
  scrubs `ry` / `explode` continuously through the pinned anatomy sequence.
- The render loop critically damps toward that target every frame.

Nothing about the shoe's transform passes through React state, so scrolling never re-renders
the tree, and scrubbing fast can never leave the choreography half-finished. Successive poses
carry a monotonically decreasing `ry`, so the shoe turns one continuous direction from hero to
footer rather than snapping back.

### Layering

The canvas sits at `z-index: 2`, and there is one rule for everything around it, in
`layout.css`:

- **Display headlines stay below it.** The shoe cropping a headline is the layout.
- **Everything you have to read is lifted above it** — body copy, labels, figures, captions,
  controls. One selector list, not per-element patching.

The trap is stacking contexts. `will-change: transform`, animated transforms and
**`position: sticky`** all create one whether you asked for it or not, which silently drags
every lifted child back under the canvas. Where a block needs one (the hero foot, the quote
marquee, both pinned sections), the lift goes on the container rather than its children.

### Keeping copy and shoe apart

Legibility is a layout problem before it is a z-index problem. Two rules do the work:

- **A reserved copy column.** `--col` in `base.css` caps every text block at a width that
  clears the shoe, and each section pins it to the side the shoe is not on. Sizing a column
  to look right on one screen is how it ends up colliding on the next.
- **Per-section shoe scale.** The hero can carry a shoe at 60% of the viewport because its
  copy sits above and below it. A two-column text section cannot. Text sections run 0.70–0.84
  in `SCENES`; sizing them all alike is what put the shoe through the headlines.

## Structure

```
src/
  three/
    Stage.tsx          canvas, studio lighting, rig, hotspots, light disc
    Sneaker.tsx        part assembly, colourway lerping, exploded view
    pose.ts            shared target pose
    sneaker/           profile.ts · build.ts · materials.ts
  lib/
    scroll.ts          Lenis + ScrollTrigger choreography
    blueprint.ts       last -> SVG line art
    Split.tsx          per-word headline masks
  sections/            hero · manifesto · anatomy · studio · tech · craft ·
                       collection · voices · order
  styles/              base (tokens, type, primitives) · layout · sections
```

## Notes

- Picking a colourway retints the entire page: `--accent` is written to `:root`, and the shoe
  lerps its materials toward the new palette rather than cutting.
- `prefers-reduced-motion` disables Lenis, the reveal transitions and the parallax.
- Fonts load from Google Fonts; everything else is self-contained.
