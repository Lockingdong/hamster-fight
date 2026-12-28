import { normals } from './common'
import type { Character, HitWindow } from './types'

const spinHit = (from: number, to: number, last: boolean): HitWindow => ({
  from, to, box: { x: -50, y: 5, w: 118, h: 62 }, dmg: 38, stun: 20, blockstun: 12, kb: 4,
  launch: last ? 7 : undefined, level: 'mid', stop: 5,
})

export const flash: Character = {
  id: 'flash', name: '閃電', type: '速度', blurb: '腳程最快的黑毛鼠，靠近身連打取勝，但很怕被抓到。',
  hp: 945, size: 0.92, walkF: 5.2, walkB: 4, dash: 12, jumpV: 16.5, airV: 6, range: 120,
  moveInfo: { spA: '貼地高速衝撞', spB: '縮成球旋轉，多段攻擊，空中也能用', super: '化為殘影連續攻擊' },
  moves: {
    ...normals({ reach: 86, dmg: 0.98, slow: -1, throwDmg: 115 }),
    spA: {
      name: '疾風突進', kind: 'special', pose: 'lunge', total: 40, stopOnHit: true,
      motion: [{ from: 9, to: 20, vx: 15 }],
      hits: [{ from: 10, to: 21, box: { x: 0, y: 25, w: 68, h: 55 }, dmg: 88, stun: 24, blockstun: 16, kb: 8, launch: 6, level: 'mid', stop: 11 }],
    },
    spB: {
      name: '空中旋風', kind: 'special', pose: 'spin', total: 60, landRec: 11, airOk: true,
      motion: [{ from: 5, to: 24, vx: 6 }, { from: 5, to: 5, vy: 8.5 }],
      hits: [spinHit(6, 9, false), spinHit(12, 15, false), spinHit(18, 22, true)],
    },
    super: {
      name: '殘影亂打', kind: 'super', pose: 'flurry', total: 82, stopOnHit: true, invuln: [1, 14],
      motion: [{ from: 5, to: 24, vx: 17 }],
      hits: Array.from({ length: 10 }, (_, i) => ({
        from: 6 + i * 6, to: 11 + i * 6, box: { x: 0, y: 20, w: 105, h: 75 },
        dmg: i === 9 ? 80 : 40, stun: 26, blockstun: 14, kb: i === 9 ? 10 : 1,
        launch: i === 9 ? 12 : undefined, level: 'mid' as const, stop: i === 9 ? 14 : 3,
      })),
    },
  },
}
