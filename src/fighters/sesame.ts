import { normals } from './common'
import type { Character } from './types'

/** 闖關的魔王，破關後才能在自由對戰使用 */
export const sesame: Character = {
  id: 'sesame', name: '芝麻', type: '霸氣', blurb: '舊倉庫的瓜子大王，動作慢，瓜子用不完。',
  hp: 1120, size: 1.22, walkF: 3.6, walkB: 2.8, dash: 8.2, jumpV: 16, airV: 4.3, range: 210,
  moveInfo: { spA: '一次撒出三顆瓜子，弧線都不一樣', spB: '重踩地面，要蹲防或跳開', super: '瓜子像雪崩一樣從天上倒下來' },
  moves: {
    ...normals({ reach: 102, dmg: 1.12, slow: 1, throwDmg: 145 }),
    spA: {
      name: '瓜子散射', kind: 'special', pose: 'scatter', total: 40, hits: [],
      spawn: [[5, 9], [8, 7], [11.5, 4]].map(([vx, vy]) => ({ at: 14, proj: 'spray' as const, x: 46, y: 96, vx, vy })),
    },
    spB: {
      name: '震地', kind: 'special', pose: 'stomp', total: 44, quake: 16,
      hits: [{ from: 16, to: 20, box: { x: -30, y: 0, w: 205, h: 24 }, dmg: 85, stun: 24, blockstun: 16, kb: 5, launch: 8, level: 'low', stop: 10 }],
    },
    super: {
      name: '瓜子雪崩', kind: 'super', pose: 'avalanche', total: 92, hits: [], invuln: [1, 14],
      // 一半由近到遠掃過去，一半追著對手掉
      spawn: Array.from({ length: 20 }, (_, i) => ({
        at: 10 + i * 3, proj: 'drop' as const, x: 60 + i * 34, y: 500, vx: 0, vy: -11, ...(i % 2 ? { overOpponent: 110 } : {}),
      })),
    },
  },
}
