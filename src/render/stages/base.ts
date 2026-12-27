import { STAGE_W } from '../../sim/state'
import type { Ctx } from '../px'

/** 低解析畫面：1 像素等於 2 個對戰單位 */
export const PX = 2
export const VIEW_H = 270
export const FLOOR = 226
/** 場地寬度，以及捲動較慢的背景層寬度 */
export const FIELD = STAGE_W / PX, BACK = 680

/** 由遠到近：背景 → 會動的東西 → 蓋在它前面的東西（窗框、管壁）→ 地面 */
export interface StageArt {
  back: (c: Ctx) => void
  /** bx 是背景層的捲動量，t 是格數 */
  live?: (c: Ctx, bx: number, t: number) => void
  mid?: (c: Ctx) => void
  front: (c: Ctx) => void
  /** 畫在最前面的光線，角色後面 */
  glow?: (c: Ctx, bx: number, t: number) => void
}

export function layer(w: number, h: number, paint: (c: Ctx) => void) {
  const cv = document.createElement('canvas')
  cv.width = w; cv.height = h
  paint(cv.getContext('2d')!)
  return cv
}
/** 固定的假亂數，讓每次畫出來的場景一樣 */
export const rnd = (n: number) => { const v = Math.sin(n * 91.7) * 47453.3; return v - Math.floor(v) }
