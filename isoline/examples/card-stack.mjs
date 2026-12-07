// Echo stack: one bright card on top, copies fading below, a glyph on the top face, guides on the outer edges.
import fs from 'node:fs'
import { regular, roundedRect, scene, sides } from '../scripts/isoline.mjs'

const s = scene()
const plate = regular({ radius: 44, sides: 6, round: 6 })
const { left, right } = sides(plate)
s.stack({ count: 5, gap: 6, draw: (z, i, tone) => s.prism(plate, { z, h: i ? 2 : 5, tone }) })
s.guide(left, -24, 0)
s.guide(right, -24, 0)
s.glyph(regular({ cx: -10, cy: -6, radius: 7, sides: 28 }), { z: 5 })
s.glyph(roundedRect({ x: 2, y: -12, w: 9, d: 28, r: 4.5 }), { z: 5 })

fs.writeFileSync(new URL('./card-stack.svg', import.meta.url), s.svg({ theme: 'dark' }))
