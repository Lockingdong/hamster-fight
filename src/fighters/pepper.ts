import { normals } from './common'
import type { Character } from './types'

export const pepper: Character = {
  id: 'pepper', name: '胡椒', type: '遠程', blurb: '愛丟食物的小廚師，用花生和陷阱把對手擋在遠處。',
  hp: 970, size: 0.97, walkF: 3.8, walkB: 3.6, dash: 9, jumpV: 16.5, airV: 5, range: 340,
  moveInfo: { spA: '拋出弧線花生，按住前進會丟更遠', spB: '在前方放木屑陷阱，要蹲防', super: '讓堅果從對手頭上落下' },
  moves: {
    ...normals({ reach: 92, dmg: 0.95, slow: 0, throwDmg: 120 }),
    spA: {
      name: '花生拋擲', kind: 'special', pose: 'lob', total: 36, hits: [],
      spawn: [{ at: 12, proj: 'peanut', x: 40, y: 92, vx: 6, vy: 9, fwd: 3.5, chain: { vx: 9, vy: 0 } }],
    },
    spB: {
      name: '木屑陷阱', kind: 'special', pose: 'place', total: 36, hits: [],
      spawn: [{ at: 14, proj: 'trap', x: 105, y: 0, vx: 0, vy: 0, fwd: 0 }],
    },
    super: {
      name: '堅果雨', kind: 'super', pose: 'rain', total: 74, hits: [], invuln: [1, 14],
      spawn: Array.from({ length: 12 }, (_, i) => ({
        at: 8 + i * 5, proj: 'nut' as const, x: 0, y: 500, vx: 0, vy: -12, overOpponent: i % 2 ? 90 : 25,
      })),
    },
  },
}
