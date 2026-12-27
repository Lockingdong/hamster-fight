import { daifuku } from './daifuku'
import { flash } from './flash'
import { mochi } from './mochi'
import { pepper } from './pepper'
import { sesame } from './sesame'
import type { Character, CharId, ProjDef, ProjId } from './types'

export const CHARS: Record<CharId, Character> = { mochi, flash, daifuku, pepper, sesame }
/** 一開始就能選的四隻，也是闖關的主角；芝麻要破關才會出現 */
export const CHAR_IDS: CharId[] = ['mochi', 'flash', 'daifuku', 'pepper']

export const PROJ: Record<ProjId, ProjDef> = {
  seed: { w: 34, h: 24, g: 0, life: 170, arm: 0, limit: 1, dmg: 65, stun: 22, blockstun: 15, kb: 8, level: 'mid', stop: 8 },
  superSeed: { w: 38, h: 28, g: 0, life: 120, arm: 0, limit: 99, dmg: 46, stun: 26, blockstun: 14, kb: 4, level: 'mid', stop: 3, isSuper: true },
  peanut: { w: 34, h: 30, g: 0.42, life: 200, arm: 0, limit: 1, dmg: 68, stun: 23, blockstun: 15, kb: 7, level: 'mid', stop: 8 },
  trap: { w: 62, h: 26, g: 0, life: 420, arm: 22, limit: 1, dmg: 60, stun: 24, blockstun: 16, kb: 4, launch: 9, level: 'low', stop: 9, stays: true },
  spray: { w: 28, h: 24, g: 0.4, life: 200, arm: 0, limit: 1, dmg: 40, stun: 22, blockstun: 14, kb: 6, level: 'mid', stop: 5 },
  drop: { w: 32, h: 40, g: 0.15, life: 120, arm: 0, limit: 99, dmg: 50, stun: 28, blockstun: 14, kb: 2, level: 'mid', stop: 3, isSuper: true },
  nut: { w: 40, h: 40, g: 0.15, life: 120, arm: 0, limit: 99, dmg: 58, stun: 28, blockstun: 14, kb: 2, level: 'mid', stop: 4, isSuper: true },
}
export type { Character, CharId, ProjId }
