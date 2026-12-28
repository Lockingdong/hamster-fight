import { describe, expect, it } from 'vitest'
import { CHARS, type CharId } from '../src/fighters'
import { Effects, MAX_PARTICLES, tierOf } from '../src/render/effects'
import type { GameEvent, HitBy, MatchState } from '../src/sim/state'
import { step } from '../src/sim/step'
import { ready } from './helpers'

const LIGHT = 16, HEAVY = 32, SPECIAL = 64, SUPER = 128
const hit = (power: number, by: HitBy = 'body'): GameEvent => ({ type: 'hit', who: 1, x: 700, y: 60, power, by })
const ko: GameEvent = { type: 'ko', who: 1, x: 700, y: 60, power: 0 }
/** 只送事件，不推進對戰 */
const send = (fx: Effects, s: MatchState, ...events: GameEvent[]) => { s.events = events; fx.consume(s); fx.update() }

/** 按一下招式，收集每次打中的級別 */
function tiers(id: CharId, btn: number, dist = 90) {
  const s = ready(id, 'mochi', dist), seen: string[] = []
  s.fighters[0].meter = 1000
  s.fighters[1].hp = s.fighters[1].maxHp = 99999
  for (let i = 0; i < 260; i++) { step(s, i < 2 ? btn : 0, 0); for (const e of s.events) if (e.type === 'hit') seen.push(tierOf(e, s)) }
  return seen
}

describe('打擊效果分級', () => {
  it('輕、重、特殊技各用自己的級別', () => {
    expect(tiers('mochi', LIGHT)).toEqual(['light'])
    expect(tiers('mochi', HEAVY)).toEqual(['heavy'])
    expect(tiers('mochi', SPECIAL, 200)).toEqual(['special'])
    expect(tiers('flash', SPECIAL, 200)).toEqual(['special'])
  })
  it('每隻的必殺技最多只有一次最後一擊', () => {
    for (const id of Object.keys(CHARS) as CharId[]) {
      const seen = tiers(id, SUPER, 120)
      expect(seen.length, id).toBeGreaterThan(0)
      expect(seen.slice(0, -1).every(t => t === 'super'), `${id} ${seen}`).toBe(true)
    }
    for (const id of Object.keys(CHARS) as CharId[]) expect(tiers(id, SUPER, 120).at(-1), id).toBe('finale')
  })
})

describe('閃光與數量上限', () => {
  it('全螢幕閃光一秒內最多兩次', () => {
    const fx = new Effects(() => false), s = ready()
    let n = 0
    for (let i = 0; i < 59; i++) { const before = fx.flash; send(fx, s, ...(i % 15 ? [] : [ko])); if (fx.flash > before) n++ }
    expect(n).toBe(2)
  })
  it('一般攻擊不會閃全螢幕', () => {
    const fx = new Effects(() => false), s = ready()
    for (const e of [hit(1), hit(2), hit(3, 'throw'), hit(1, 'shot')]) { send(fx, s, e); expect(fx.flash).toBe(0) }
  })
  it('減少動態效果時不閃，震動變小', () => {
    const loud = new Effects(() => false), calm = new Effects(() => true), s = ready()
    send(loud, s, ko); send(calm, s, ko)
    expect(loud.flash).toBeGreaterThan(0)
    expect(calm.flash).toBe(0)
    expect(calm.shake).toBeLessThan(loud.shake * 0.4)
    expect(calm.count).toBeGreaterThan(0)
  })
  it('特效再多也不超過上限', () => {
    const fx = new Effects(() => false), s = ready()
    for (let i = 0; i < 40; i++) { fx.charge('sesame', 300, 226, 1); send(fx, s, ko); expect(fx.count).toBeLessThanOrEqual(MAX_PARTICLES) }
  })
})
