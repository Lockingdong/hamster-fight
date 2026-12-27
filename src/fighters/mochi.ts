import { normals } from './common'
import type { Character } from './types'

export const mochi: Character = {
  id: 'mochi', name: '麻糬', type: '均衡', blurb: '什麼都會一點的紅頭帶新秀，適合第一次玩。',
  hp: 980, size: 1, walkF: 4, walkB: 3.1, dash: 9.5, jumpV: 16.5, airV: 4.8, range: 230,
  moveInfo: { spA: '吐出瓜子直線飛行', spB: '鼓起頰囊往上頂，出招瞬間無敵，專打空中', super: '一口氣吐出整袋瓜子' },
  moves: {
    ...normals({ reach: 92, dmg: 1, slow: 0, throwDmg: 130 }),
    spA: {
      name: '瓜子飛彈', kind: 'special', pose: 'cast', total: 45, hits: [],
      spawn: [{ at: 13, proj: 'seed', x: 56, y: 66, vx: 7.5, vy: 0 }],
    },
    spB: {
      name: '升空頰囊頂', kind: 'special', pose: 'uppercut', total: 60, landRec: 20, invuln: [1, 7],
      motion: [{ from: 5, to: 9, vx: 4 }, { from: 6, to: 6, vy: 14 }],
      hits: [{ from: 4, to: 13, box: { x: 0, y: 40, w: 82, h: 95 }, dmg: 100, stun: 24, blockstun: 16, kb: 5, launch: 11, level: 'mid', stop: 12 }],
    },
    super: {
      name: '瓜子大連射', kind: 'super', pose: 'barrage', total: 84, hits: [], invuln: [1, 12],
      spawn: Array.from({ length: 9 }, (_, i) => ({
        at: 10 + i * 6, proj: 'superSeed' as const, x: 58, y: 60 + (i % 3) * 9, vx: 13, vy: 0,
      })),
    },
  },
}
