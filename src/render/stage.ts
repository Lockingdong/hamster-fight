import type { Ctx } from './px'
import { BACK, FIELD, layer, VIEW_H, type StageArt } from './stages/base'
import { dojo } from './stages/dojo'
import { kitchen } from './stages/kitchen'
import { sill } from './stages/sill'
import { storeroom } from './stages/storeroom'
import { tubes } from './stages/tubes'

export { FLOOR, PX, VIEW_H } from './stages/base'
export type StageId = 'kitchen' | 'dojo' | 'tubes' | 'sill' | 'storeroom'
/** 一開始就能選的場地；舊倉庫要破關才會出現 */
export const STAGE_IDS: StageId[] = ['kitchen', 'dojo', 'tubes', 'sill']
export const STAGE_NAMES: Record<StageId, string> = { kitchen: '廚房', dojo: '道場', tubes: '水管賽道', sill: '窗台花園', storeroom: '舊倉庫' }
export const MIN_W = 480, MAX_W = 600

const ART: Record<StageId, StageArt> = { kitchen, dojo, tubes, sill, storeroom }
/** 背景層捲動較慢，產生景深 */
const PARALLAX = (BACK - MAX_W) / (FIELD - MAX_W)

interface Layers { back: HTMLCanvasElement; mid: HTMLCanvasElement | null; front: HTMLCanvasElement }
const cache = new Map<StageId, Layers>()

/** camX 是畫面左緣在場地中的像素位置 */
export function drawStage(c: Ctx, id: StageId, camX: number, viewW: number, t: number) {
  const a = ART[id]
  let l = cache.get(id)
  if (!l) cache.set(id, l = { back: layer(BACK, VIEW_H, a.back), mid: a.mid ? layer(BACK, VIEW_H, a.mid) : null, front: layer(FIELD, VIEW_H, a.front) })
  const bx = Math.round(Math.min(camX * PARALLAX, BACK - viewW))
  c.drawImage(l.back, -bx, 0)
  a.live?.(c, bx, t)
  if (l.mid) c.drawImage(l.mid, -bx, 0)
  c.drawImage(l.front, -camX, 0)
  a.glow?.(c, bx, t)
}
