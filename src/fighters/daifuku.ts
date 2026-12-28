import { normals } from './common'
import type { Character } from './types'

export const daifuku: Character = {
  id: 'daifuku', name: '大福', type: '力量', blurb: '又圓又重的相撲力士，動作慢，但抓到一次就很痛。',
  hp: 1100, size: 1.2, walkF: 3.6, walkB: 2.5, dash: 8.5, jumpV: 16, airV: 4.2, range: 110,
  moveInfo: { spA: '縮成球滾過去，可穿過飛行道具', spB: '近距離抱摔，無法防禦', super: '變成巨大倉鼠跳起壓頂' },
  moves: {
    ...normals({ reach: 102, dmg: 1.07, slow: 1, throwDmg: 150 }),
    spA: {
      name: '滾球衝撞', kind: 'special', pose: 'roll', total: 54, stopOnHit: true, low: true, projInvuln: [4, 38],
      motion: [{ from: 12, to: 38, vx: 11.5 }],
      hits: [{ from: 13, to: 38, box: { x: -20, y: 0, w: 74, h: 78 }, dmg: 100, stun: 24, blockstun: 17, kb: 9, launch: 7, level: 'mid', stop: 13 }],
    },
    spB: {
      name: '麻糬抱摔', kind: 'special', pose: 'grab', total: 46, hits: [],
      grab: { at: 7, range: 146, dmg: 200 },
    },
    super: {
      name: '巨大化壓頂', kind: 'super', pose: 'giant', total: 90, landRec: 26, invuln: [1, 27], projInvuln: [1, 90],
      motion: [{ from: 6, to: 6, vy: 18, homing: true }],
      hits: [{ from: 27, to: 60, box: { x: -105, y: -15, w: 210, h: 150 }, dmg: 310, stun: 30, blockstun: 24, kb: 10, launch: 12, level: 'mid', stop: 18 }],
    },
  },
}
