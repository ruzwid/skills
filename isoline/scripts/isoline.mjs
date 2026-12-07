// isoline: true-isometric, stroke-only line art as SVG or a React component. No dependencies.
// World units: x runs down-right, y runs down-left, z runs up. One unit is one screen pixel along an axis.

const COS = Math.cos(Math.PI / 6)
const SIN = 0.5
const TAU = Math.PI * 2

export const project = ([x, y, z]) => [(x - y) * COS, (x + y) * SIN - z]

const r1 = (n) => {
  const v = Math.round(n * 10) / 10
  return Object.is(v, -0) ? '0' : String(v)
}

const pathOf = (pts, closed) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`).join('') + (closed ? 'Z' : '')

function hull(points) {
  const s = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  if (s.length < 3) return s
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list) => {
    const out = []
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop()
      out.push(p)
    }
    return out
  }
  const lower = half(s)
  const upper = half([...s].reverse())
  return [...lower.slice(0, -1), ...upper.slice(0, -1)]
}

/** A plan-view ring (counter-clockwise or not) for a rounded rectangle. */
export function roundedRect({ x = 0, y = 0, w, d, r = 0 }, steps = 6) {
  const rad = Math.max(0, Math.min(r, w / 2, d / 2))
  if (!rad)
    return [
      [x, y],
      [x + w, y],
      [x + w, y + d],
      [x, y + d],
    ]
  const corners = [
    [x + w - rad, y + rad, -90],
    [x + w - rad, y + d - rad, 0],
    [x + rad, y + d - rad, 90],
    [x + rad, y + rad, 180],
  ]
  const out = []
  out.corners = []
  for (const [cx, cy, start] of corners) {
    for (let i = 0; i <= steps; i++) {
      const a = ((start + (90 * i) / steps) * Math.PI) / 180
      out.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)])
    }
    const mid = ((start + 45) * Math.PI) / 180
    const n = [Math.cos(mid), Math.sin(mid)]
    out.corners.push({ p: [cx + rad * n[0], cy + rad * n[1]], n })
  }
  return out
}

/** A regular polygon in plan (sides >= 3), optionally with rounded corners. */
export function regular({ cx = 0, cy = 0, radius, sides, rotate = 0, round = 0 }, steps = 5) {
  const pts = Array.from({ length: sides }, (_, i) => {
    const a = (rotate * Math.PI) / 180 + (TAU * i) / sides
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)]
  })
  return round ? roundCorners(pts, round, steps) : pts
}

/** Rounds every corner of a convex plan polygon by `radius`. */
export function roundCorners(pts, radius, steps = 5) {
  const out = []
  out.corners = []
  const n = pts.length
  const c = centroid(pts)
  for (let i = 0; i < n; i++) {
    const p = pts[i]
    const a = pts[(i - 1 + n) % n]
    const b = pts[(i + 1) % n]
    const ua = norm([a[0] - p[0], a[1] - p[1]])
    const ub = norm([b[0] - p[0], b[1] - p[1]])
    const angle = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1])))
    const cut = radius / Math.tan(angle / 2)
    const s = [p[0] + ua[0] * cut, p[1] + ua[1] * cut]
    const e = [p[0] + ub[0] * cut, p[1] + ub[1] * cut]
    for (let k = 0; k <= steps; k++) {
      const t = k / steps
      const q0 = lerp(s, p, t)
      const q1 = lerp(p, e, t)
      out.push(lerp(q0, q1, t))
    }
    const m = lerp(lerp(s, p, 0.5), lerp(p, e, 0.5), 0.5)
    out.corners.push({ p: m, n: norm([m[0] - c[0], m[1] - c[1]]) })
  }
  return out
}

const centroid = (pts) => [
  pts.reduce((s, p) => s + p[0], 0) / pts.length,
  pts.reduce((s, p) => s + p[1], 0) / pts.length,
]

/** A circle ring in plan. */
export const circle = ({ cx = 0, cy = 0, r }, steps = 56) =>
  Array.from({ length: steps }, (_, i) => [
    cx + r * Math.cos((TAU * i) / steps),
    cy + r * Math.sin((TAU * i) / steps),
  ])

const norm = ([x, y]) => {
  const l = Math.hypot(x, y) || 1
  return [x / l, y / l]
}
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/** The plan points that form a ring's left and right edges on screen, where stack guides belong. */
export function sides(ring, out = 4) {
  const key = ([x, y]) => x - y
  const sorted = [...ring].sort((a, b) => key(a) - key(b))
  const [lx, ly] = sorted[0]
  const [rx, ry] = sorted[sorted.length - 1]
  const o = out / (2 * COS)
  return { left: [lx - o, ly + o], right: [rx + o, ry - o] }
}

/** Plan directions that read as screen directions, for placing things around an object. */
export const SCREEN = { right: -45, down: 45, left: 135, up: -135 }

/** Moves a plan ring by dx, dy. */
export const shift = (ring, dx = 0, dy = 0) => ring.map(([x, y]) => [x + dx, y + dy])

const THEMES = {
  dark: { bg: '#141414', ink: '#ececec', accent: '#8b8cf6' },
  light: { bg: '#ffffff', ink: '#232323', accent: '#5e5ce6' },
}

/**
 * A scene collects items in painter's order: draw back-to-front, bottom-to-top.
 * Solids are filled with the background so whatever is in front hides the lines behind it.
 */
export function scene({ stroke = 1.5, dash = [2.5, 3] } = {}) {
  const items = []
  const all = []
  let alpha = 1

  const proj = (p) => {
    const q = project(p)
    all.push(q)
    return q
  }
  const add = (item) => items.push({ tone: 1, ...item, tone: (item.tone ?? 1) * alpha })

  /** Extrudes a convex plan ring from z to z + h. Visible silhouette, top face and front corner edges. */
  function solid(ring, { z = 0, h = 0, tone = 1, ink, dashed, edges = true, top = true } = {}) {
    const topPts = ring.map(([x, y]) => proj([x, y, z + h]))
    const botPts = h ? ring.map(([x, y]) => proj([x, y, z])) : []
    add({ d: pathOf(hull([...topPts, ...botPts]), true), fill: 'bg', tone, ink, dashed })
    if (h && top) add({ d: pathOf(topPts, true), tone, ink, dashed })
    if (!h || edges === false) return
    for (const { p, n } of cornersOf(ring))
      if (n[0] + n[1] > 0.05 && Math.abs(n[0] - n[1]) < 1.35)
        add({ d: pathOf([proj([p[0], p[1], z]), proj([p[0], p[1], z + h])]), tone, ink, dashed })
  }

  return {
    /** Rounded box: { x, y, w, d, r, z, h }. */
    box: ({ x = 0, y = 0, w, d, r = 0, ...rest }) => solid(roundedRect({ x, y, w, d, r }), rest),
    /** Any convex plan ring extruded: hexagons, plates, cards. */
    prism: (ring, opts = {}) => solid(ring, opts),
    /** Cylinder: { cx, cy, r, z, h }. */
    cylinder: ({ cx = 0, cy = 0, r, ...rest }) => solid(circle({ cx, cy, r }), { ...rest, edges: false }),
    /** A flat outline lying on the plane z (a slot, a glyph, a ring on a top face). */
    flat: (ring, { z = 0, closed = true, tone = 1, ink, dashed, fill } = {}) =>
      add({ d: pathOf(ring.map(([x, y]) => proj([x, y, z])), closed), tone, ink, dashed, fill }),
    /** A filled glyph on the plane z with no stroke, e.g. an avatar or text lines on a card. */
    glyph: (ring, { z = 0, tone = 0.45, ink } = {}) =>
      add({ d: pathOf(ring.map(([x, y]) => proj([x, y, z])), true), fill: 'ink', stroke: false, tone, ink }),
    /** A straight 3D line. */
    line: (a, b, { tone = 1, ink, dashed } = {}) => add({ d: pathOf([proj(a), proj(b)]), tone, ink, dashed }),
    /** A polyline through 3D points; use for chevrons, arrows, wires. */
    path: (pts, { tone = 1, ink, dashed, closed = false } = {}) =>
      add({ d: pathOf(pts.map(proj), closed), tone, ink, dashed }),
    /** A dashed vertical guide from z0 to z1, for stacks and exploded views. */
    guide: ([x, y], z0, z1, { tone = 0.55, ink } = {}) =>
      add({ d: pathOf([proj([x, y, z0]), proj([x, y, z1])]), tone, ink, dashed: true }),
    /**
     * Echo stack: draws `count` copies bottom-up, `gap` apart, fading toward the bottom.
     * draw(z, i, tone) draws one copy; i = 0 is the top (brightest) copy.
     */
    stack: ({ count, gap, z = 0, fade = [1, 0.62, 0.42, 0.28, 0.18], draw }) => {
      for (let i = count - 1; i >= 0; i--) draw(z - i * gap, i, fade[Math.min(i, fade.length - 1)])
    },
    /** Runs draw() with every tone multiplied by `by`, e.g. a whole ghosted object. */
    faded: (by, draw) => {
      const was = alpha
      alpha *= by
      draw()
      alpha = was
    },
    items,
    bounds: () => bounds(all, stroke),
    svg: (opts = {}) => toSvg(items, bounds(all, stroke), { stroke, dash, ...opts }),
    component: (opts = {}) => toComponent(items, bounds(all, stroke), { stroke, dash, ...opts }),
  }
}

/** Vertical-edge candidates: rounded rings carry their arc midpoints; sharp rings use their vertices. */
function cornersOf(ring) {
  if (ring.corners) return ring.corners
  if (ring.length > 12) return []
  const c = centroid(ring)
  return ring.map((p) => ({ p, n: norm([p[0] - c[0], p[1] - c[1]]) }))
}

function bounds(pts, stroke) {
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const pad = stroke
  const x = Math.min(...xs) - pad
  const y = Math.min(...ys) - pad
  return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y }
}

function paint(item, c) {
  const ink = item.ink === 'accent' ? c.accent : c.ink
  const fill = item.fill === 'bg' ? c.bg : item.fill === 'ink' ? ink : 'none'
  return { ink, fill }
}

function frame(b, pad) {
  return { x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 }
}

/** SVG string. theme: 'dark' | 'light' for a standalone preview with a background, 'css' to inherit colours. */
function toSvg(items, b, { stroke, dash, theme = 'css', pad = 4, scale = 1, title } = {}) {
  const f = frame(b, pad)
  const c =
    theme === 'css'
      ? { bg: 'var(--isoline-bg, Canvas)', ink: 'currentColor', accent: 'var(--isoline-accent, currentColor)' }
      : THEMES[theme]
  const body = items
    .map((it) => {
      const { ink, fill } = paint(it, c)
      const a = [`d="${it.d}"`, `fill="${fill}"`]
      if (it.fill === 'ink') a.push(`fill-opacity="${r1(it.tone)}"`)
      if (it.stroke !== false) {
        a.push(`stroke="${ink}"`)
        if (it.tone < 1) a.push(`stroke-opacity="${Math.round(it.tone * 100) / 100}"`)
        if (it.dashed) a.push(`stroke-dasharray="${dash.join(' ')}"`)
      }
      return `  <path ${a.join(' ')}/>`
    })
    .join('\n')
  const bg = theme === 'css' ? '' : `  <rect x="${r1(f.x)}" y="${r1(f.y)}" width="${r1(f.w)}" height="${r1(f.h)}" fill="${c.bg}"/>\n`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r1(f.x)} ${r1(f.y)} ${r1(f.w)} ${r1(f.h)}" width="${r1(f.w * scale)}" height="${r1(f.h * scale)}" fill="none" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"${title ? ` role="img" aria-label="${title}"` : ' aria-hidden="true"'}>\n${bg}${body}\n</svg>\n`
}

/** A React (TSX) component that inherits currentColor; set --isoline-bg to the surface it sits on. */
function toComponent(items, b, { stroke, dash, name = 'Illustration', pad = 4 } = {}) {
  const f = frame(b, pad)
  const body = items
    .map((it) => {
      const fill =
        it.fill === 'bg' ? 'var(--isoline-bg, Canvas)' : it.fill === 'ink' ? (it.ink === 'accent' ? 'var(--isoline-accent, currentColor)' : 'currentColor') : 'none'
      const a = [`d="${it.d}"`, `fill="${fill}"`]
      if (it.fill === 'ink') a.push(`fillOpacity={${r1(it.tone)}}`)
      if (it.stroke !== false) {
        if (it.ink === 'accent') a.push('stroke="var(--isoline-accent, currentColor)"')
        if (it.tone < 1) a.push(`strokeOpacity={${Math.round(it.tone * 100) / 100}}`)
        if (it.dashed) a.push(`strokeDasharray="${dash.join(' ')}"`)
      } else a.push('stroke="none"')
      return `      <path ${a.join(' ')} />`
    })
    .join('\n')
  return `import type { SVGProps } from 'react'

export function ${name}(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="${r1(f.x)} ${r1(f.y)} ${r1(f.w)} ${r1(f.h)}"
      width={${Math.round(f.w)}}
      height={${Math.round(f.h)}}
      fill="none"
      stroke="currentColor"
      strokeWidth={${stroke}}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
${body}
    </svg>
  )
}
`
}
