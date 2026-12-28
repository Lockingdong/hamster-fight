import type { Move, MoveId } from './types'

type Normals = Record<Exclude<MoveId, 'spA' | 'spB' | 'super'>, Move>

/** 四隻倉鼠共用的一般招式骨架，用觸及距離、傷害倍率、速度差做出區別。 */
export function normals(o: { reach: number; dmg: number; slow: number; throwDmg: number }): Normals {
  const { reach, slow } = o
  const d = (n: number) => Math.round(n * o.dmg)
  const L = 4 + slow
  const H = 9 + slow
  return {
    stL: {
      name: '前撲抓擊', kind: 'light', pose: 'punch', total: 14 + slow,
      hits: [{ from: L, to: L + 2, box: { x: 15, y: 58, w: reach - 15, h: 30 }, dmg: d(35), stun: 16, blockstun: 11, kb: 5, hitKb: 2, level: 'mid', stop: 6 }],
    },
    stH: {
      name: '全身衝撞', kind: 'heavy', pose: 'kick', total: 31 + slow,
      hits: [{ from: H, to: H + 3, box: { x: 15, y: 40, w: reach + 7, h: 40 }, dmg: d(80), stun: 24, blockstun: 16, kb: 9, hitKb: 6, level: 'mid', stop: 11 }],
    },
    crL: {
      name: '低頭咬腳', kind: 'light', pose: 'lowpunch', total: 14 + slow, low: true,
      hits: [{ from: L, to: L + 2, box: { x: 15, y: 8, w: reach - 17, h: 26 }, dmg: d(30), stun: 16, blockstun: 11, kb: 5, hitKb: 2, level: 'low', stop: 6 }],
    },
    crH: {
      name: '貼地滑鏟', kind: 'heavy', pose: 'sweep', total: 36 + slow, hitTotal: H + 11, low: true,
      hits: [{ from: H, to: H + 3, box: { x: 10, y: 0, w: reach + 14, h: 24 }, dmg: d(70), stun: 24, blockstun: 15, kb: 6, hitKb: 0, launch: 11, level: 'low', stop: 10 }],
    },
    airL: {
      name: '空中抓擊', kind: 'light', pose: 'airpunch', total: 99, landRec: 4,
      hits: [{ from: 4, to: 14, box: { x: 0, y: 15, w: reach - 14, h: 45 }, dmg: d(40), stun: 18, blockstun: 12, kb: 5, level: 'high', stop: 7 }],
    },
    airH: {
      name: '肚子重壓', kind: 'heavy', pose: 'airkick', total: 99, landRec: 5,
      hits: [{ from: 7 + slow, to: 15 + slow, box: { x: 0, y: -5, w: reach - 4, h: 50 }, dmg: d(80), stun: 23, blockstun: 15, kb: 7, level: 'high', stop: 10 }],
    },
    throw: {
      name: '咬住甩出', kind: 'throw', pose: 'throw', total: 42, hits: [],
      grab: { at: 4, range: 108, dmg: o.throwDmg },
    },
  }
}
