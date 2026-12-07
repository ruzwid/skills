// Exploded view: a lid lifted off its box, dashed guides showing where it came from, an item floating between.
import fs from 'node:fs'
import { scene } from '../scripts/isoline.mjs'

const s = scene()
const B = { x: -30, y: -30, w: 60, d: 60, r: 6 }
s.box({ ...B, z: 0, h: 26 })
s.flat([[-24, -24], [24, -24], [24, 24], [-24, 24]], { z: 26, tone: 0.5, dashed: true })
s.box({ x: -12, y: -12, w: 24, d: 24, r: 3, z: 38, h: 10, tone: 0.7 })
for (const [x, y] of [[-30, 30], [30, -30]]) s.guide([x, y], 30, 74)
s.box({ ...B, x: -32, y: -32, w: 64, d: 64, z: 76, h: 6 })

fs.writeFileSync(new URL('./exploded-box.svg', import.meta.url), s.svg({ theme: 'dark' }))
