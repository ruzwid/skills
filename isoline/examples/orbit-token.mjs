// Orbit: one solid token in the middle, its empty slot dashed below, chevrons around it with fading echoes.
import fs from 'node:fs'
import { circle, scene, SCREEN } from '../scripts/isoline.mjs'

const s = scene()
s.flat(circle({ r: 22 }), { z: -13, dashed: true, tone: 0.55 })
s.cylinder({ r: 22, z: 0, h: 8 })
s.flat(circle({ r: 15 }), { z: 8, tone: 0.6 })
const chevron = (angle, z, tone) => {
  const a = (angle * Math.PI) / 180
  const c = [Math.cos(a), Math.sin(a)]
  const t = [-c[1], c[0]]
  const at = (r, side) => [c[0] * r + t[0] * side, c[1] * r + t[1] * side, z]
  s.path([at(46, -15), at(56, 0), at(46, 15)], { tone })
}
for (const dir of Object.values(SCREEN))
  for (const [z, tone] of [[-10, 0.22], [-5, 0.45], [0, 1]]) chevron(dir, z + 4, tone)

fs.writeFileSync(new URL('./orbit-token.svg', import.meta.url), s.svg({ theme: 'dark' }))
