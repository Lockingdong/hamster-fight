import { CHARS, PROJ } from '../fighters'
import type { Box } from '../fighters/types'
import type { Fighter, Projectile } from './state'

export interface Rect { l: number; r: number; b: number; t: number }
export const overlap = (a: Rect, b: Rect): boolean => a.l < b.r && b.l < a.r && a.b < b.t && b.b < a.t

export const moveOf = (f: Fighter) => (f.state === 'attack' && f.move ? CHARS[f.char].moves[f.move] : null)
export const bodyHalf = (f: Fighter): number => 34 * CHARS[f.char].size

export function worldBox(f: Fighter, box: Box): Rect {
  const l = f.facing === 1 ? f.x + box.x : f.x - box.x - box.w
  return { l, r: l + box.w, b: f.y + box.y, t: f.y + box.y + box.h }
}

export function hurtRect(f: Fighter): Rect {
  const s = CHARS[f.char].size
  const low = f.state === 'crouch' || (f.crouching && (f.state === 'hitstun' || f.state === 'blockstun')) || !!moveOf(f)?.low
  const half = 38 * s
  return { l: f.x - half, r: f.x + half, b: f.y, t: f.y + (low ? 80 : 118) * s }
}

export function projRect(p: Projectile): Rect {
  const d = PROJ[p.kind], b = d.stays ? p.y : p.y - d.h / 2
  return { l: p.x - d.w / 2, r: p.x + d.w / 2, b, t: b + d.h }
}
