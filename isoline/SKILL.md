---
name: isoline
description: Draw small isometric line illustrations, the quiet stroke-only 3D figures premium apps use for empty states, onboarding, feature cards, settings pages, docs and marketing spots (think stacked plates fading downward, an exploded lid over a box, a token with chevrons around it). Outputs a themeable SVG or a React component that inherits the text colour. Use this whenever someone wants an empty-state illustration, a spot or hero illustration, an isometric or 2.5D icon, "Linear-style" or "line-art" artwork, a placeholder graphic for a page with no data, or a small drawing to sit above a heading, even if they never say "isometric". Not for detailed interactive technical figures (use anatomy) or for faking product UI (use stageshow).
---

# isoline

Small isometric drawings made of lines: one object a person recognises at a glance, drawn in true isometric with a single stroke weight, solids that hide what is behind them, and depth suggested by fading echoes instead of shading. They sit quietly on a page and say what the page is about.

The library `scripts/isoline.mjs` does the geometry, so angles are exact and hidden lines are hidden. Write a short build script that calls it, render it, look at it, and output the SVG or component.

## Workflow

1. **Find the idea first; most of the quality is decided here.** Write three concepts before drawing anything, each from a different angle:
   - **The container**: what holds this content when it is full, shown empty or at rest. An inbox tray with nothing in it, a rack with every slot open.
   - **The moment**: the instant just after the last item left or before the first arrives. The final card sliding off a stack, a stamp lifted after the last approval.
   - **The mechanism**: the thing that produces the content, idle. A branch rail with no commits on it, a press with its plate raised.

   Write each as object + state + motif + one small detail that makes it specific (one card left slightly askew, a tiny tick glyph on the top face, a dashed slot where the next one will land). That detail is what makes a drawing feel made for this page instead of generic.

   Then judge them: can someone name the object in two seconds; does it say the same thing as the heading under it ("Nothing waiting on you" should feel settled, not broken); can it be drawn with 3–7 solids? Throw out any concept that is just the app's icon extruded into 3D, or a plain cube that could mean anything. Pick a physical object over a symbol: a stack of plates beats a "layers" icon. Build the best two quickly, render both, and keep the stronger, or show both if the person wants to choose. See `references/motifs.md` for starting points by situation.
2. **Choose one motif** that carries the meaning:
   - **Echo stack**: copies fading below the main object. Reads as history, many items, a feed.
   - **Exploded view**: a part lifted off with dashed guides. Reads as "open me", setup, contents.
   - **Ghost or slot**: a dashed outline where something will go. Reads as empty, waiting, not yet.
   - **Orbit**: small marks around a centre object, with fading trails. Reads as activity, assignment, sync.
   - **Path**: two objects joined by a line or arrow. Reads as flow, merge, handoff.
   One motif per drawing. Two motifs and it stops being calm.
3. **Sketch in plan.** Decide sizes in world units (1 unit is about 1 px along an axis). Typical figures span 80–140 units. Keep 3–7 solids; more than that is a diagram, not a spot.
4. **Build** with a script next to the output (see the API below). Draw in painter's order: back to front, bottom to top. Every solid is filled with the background, so later shapes cover earlier ones. That is the whole hidden-line trick, and it only works if the order is right.
5. **Render and look.** `node scripts/render.mjs out.svg` writes `out.png` with headless Chrome; open the PNG and judge it at the size it will be shown. Fix what looks off before going further (see the checklist).
6. **Output** for where it will live:
   - `s.svg({ theme: 'css' })`: inherits `currentColor` for lines; set `--isoline-bg` to the surface colour behind it and `--isoline-accent` if you used the accent.
   - `s.component({ name: 'EmptyPrs' })`: the same as a React TSX component.
   - `s.svg({ theme: 'dark' | 'light' })`: a standalone preview with a background, for review only.
7. **Integrate**: put the figure above a short heading and one sentence, then one action if there is one. Colour the lines with the app's secondary text token (not pure white or black) and set `--isoline-bg` to the exact surface colour, or the hidden-line fills will show as boxes.

## Style rules, and why

- **True isometric only.** The library projects at 30°. Never hand-place points in screen space; the eye catches a wrong angle immediately.
- **One stroke weight** (1.5 at 1x, round caps and joins). Weight changes read as emphasis you did not mean.
- **Brightness is the only depth cue.** The main object is full tone. Echoes step down to about 0.6, 0.4, 0.25. Secondary parts sit around 0.5–0.7. No gradients, no drop shadows, no fills except the background fill and at most one muted glyph.
- **Dashed means absent or possible**: a slot, a guide, a path not taken. Do not use dashes for decoration.
- **Glyphs live on faces.** A tiny avatar, a few text lines or an icon goes flat on a top face with `s.glyph` or `s.flat`, at about 0.45 tone, so it reads as printed on the object.
- **No text in the drawing.** The heading below does the talking.
- **Accent at most once**, and only on the thing the user should act on. Most figures need none.
- **Invent the object.** Take the look from references, never copy another product's drawing.

## API (scripts/isoline.mjs)

```js
import { scene, roundedRect, regular, circle, roundCorners, shift, sides, SCREEN } from '<skill>/scripts/isoline.mjs'

const s = scene({ stroke: 1.5 })            // painter's-order canvas
s.box({ x, y, w, d, r, z, h, tone })          // rounded box; r = corner radius in plan
s.prism(ring, { z, h, tone, dashed })         // any convex plan ring extruded (hexagon, card, plate)
s.cylinder({ cx, cy, r, z, h, tone })         // disc, coin, drum
s.flat(ring, { z, tone, dashed, closed })     // outline lying on plane z: slot, ring on a top face
s.glyph(ring, { z, tone })                    // filled shape on plane z, no stroke: avatar, text bar
s.line([x,y,z], [x,y,z], { tone, dashed })    // straight 3D line
s.path(points3d, { tone, dashed, closed })    // chevron, arrow, wire
s.guide([x, y], z0, z1)                       // dashed vertical construction line
s.stack({ count, gap, z, draw: (z, i, tone) => ... })  // echo copies, drawn bottom-up; i = 0 is the top
s.faded(0.5, () => { ... })                   // ghost a whole group
s.svg({ theme, pad, title }) / s.component({ name })

roundedRect({ x, y, w, d, r })  regular({ cx, cy, radius, sides, rotate, round })  circle({ cx, cy, r })
sides(ring)   // { left, right } plan points just outside the ring's screen edges, for stack guides
SCREEN        // plan angles that read as screen right/down/left/up, for placing things around an object
```

Axes: x runs down-right on screen, y runs down-left, z runs up. Things with larger x + y are nearer the viewer, so draw them later.

Plan rings are convex. For a concave shape, build it from convex pieces drawn back to front.

Read `examples/*.mjs` before your first figure: `card-stack` (echo stack with guides and a glyph), `exploded-box` (lifted lid, floating item, dashed slot), `orbit-token` (centre token, slot, chevrons with trails). Each renders to the PNG beside it.

## Checklist before handing over

- At the real display size, can someone name the object in two seconds?
- Does it carry its one specific detail, and does it agree with the copy under it?
- Is exactly one thing at full brightness, and is it the subject?
- Do any lines show through a solid? Then something is drawn out of order or a ring is not convex.
- Do guides and echoes end on something, or fade out, rather than stopping in mid-air?
- Does the figure sit centred in its viewBox with even padding? (`pad` option.)
- In the app: lines use a secondary text colour, `--isoline-bg` matches the surface, and it works in both light and dark themes.
