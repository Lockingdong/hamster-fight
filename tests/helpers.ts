import type { CharId } from '../src/fighters'
import { Cpu, type Skill } from '../src/ai/cpu'
import { createMatch, type MatchState } from '../src/sim/state'
import { step } from '../src/sim/step'

/** 直接進入可操作狀態，並把兩人放到指定距離 */
export function ready(p1: CharId = 'mochi', p2: CharId = 'mochi', dist = 90): MatchState {
  const s = createMatch(p1, p2, 1)
  while (s.phase === 'intro') step(s, 0, 0)
  s.fighters[0].x = 700
  s.fighters[1].x = 700 + dist
  return s
}
export function run(s: MatchState, n: number, a = 0, b = 0) {
  const seen: string[] = []
  for (let i = 0; i < n; i++) {
    step(s, a, b)
    for (const e of s.events) seen.push(`${e.type}${e.who}`)
  }
  return seen
}
export function playMatch(a: CharId, b: CharId, seed: number, la: Skill = 'hard', lb: Skill = 'hard', hp2?: number) {
  const s = createMatch(a, b, seed, hp2)
  const c0 = new Cpu(0, la, seed * 7 + 1), c1 = new Cpu(1, lb, seed * 13 + 5)
  let n = 0
  while (s.phase !== 'matchEnd' && n < 60 * 60 * 8) { const i = c0.next(s), j = c1.next(s); step(s, i, j); n++ }
  return { s, frames: n }
}
