import { describe, expect, it } from 'vitest'
import { CHARS } from '../src/fighters'
import type { CharId } from '../src/fighters'
import { overlap } from '../src/sim/collision'
import { clean, DOWN, HEAVY, LEFT, LIGHT, quarterCircle, RIGHT, SPECIAL, SUPER, UP } from '../src/sim/commands'
import { ForwardPush } from '../src/input/push'
import { cloneState, createMatch, MAX_METER } from '../src/sim/state'
import { step } from '../src/sim/step'
import { ready, run } from './helpers'

const HP = CHARS.mochi.hp

describe('判定框', () => {
  it('重疊才算碰到，只有邊相接不算', () => {
    expect(overlap({ l: 0, r: 10, b: 0, t: 10 }, { l: 9, r: 20, b: 9, t: 20 })).toBe(true)
    expect(overlap({ l: 0, r: 10, b: 0, t: 10 }, { l: 10, r: 20, b: 0, t: 10 })).toBe(false)
  })
  it('近距離輕拳打中，遠距離打不中', () => {
    const near = ready(); run(near, 12, LIGHT)
    expect(near.fighters[1].hp).toBe(HP - 35)
    const far = ready('mochi', 'mochi', 260); run(far, 12, LIGHT)
    expect(far.fighters[1].hp).toBe(HP)
  })
  it('角色不會重疊', () => {
    const s = ready('mochi', 'daifuku', 200)
    run(s, 60, RIGHT, LEFT)
    expect(s.fighters[1].x - s.fighters[0].x).toBeGreaterThan(70)
  })
})

describe('防禦', () => {
  it('站防擋得住中段，擋不住掃腿', () => {
    const a = ready(); expect(run(a, 14, LIGHT, RIGHT)).toContain('block1')
    expect(a.fighters[1].hp).toBe(HP)
    const b = ready(); expect(run(b, 20, HEAVY | DOWN, RIGHT)).toContain('hit1')
  })
  it('蹲防擋得住掃腿，擋不住跳躍攻擊', () => {
    const a = ready(); expect(run(a, 20, HEAVY | DOWN, RIGHT | DOWN)).toContain('block1')
    const jumpIn = (guard: number) => {
      const s = ready(); run(s, 28, UP); return run(s, 25, HEAVY, guard)
    }
    expect(jumpIn(RIGHT | DOWN)).toContain('hit1')
    expect(jumpIn(RIGHT)).toContain('block1')
  })
  it('摔技能破防', () => {
    const s = ready()
    expect(run(s, 60, RIGHT | HEAVY, RIGHT | DOWN)).toContain('throw0')
    expect(s.fighters[1].hp).toBe(HP - 130)
  })
  it('同時互摔會彈開，雙方不扣血', () => {
    const s = ready()
    expect(run(s, 30, RIGHT | HEAVY, LEFT | HEAVY)).toContain('tech-1')
    expect(s.fighters.map(f => f.hp)).toEqual([HP, HP])
  })
})

describe('連段', () => {
  it('輕拳可接重踢再接特殊技，而且後段傷害遞減', () => {
    const s = ready('mochi', 'mochi', 80)
    run(s, 6, LIGHT)
    run(s, 14, HEAVY)
    run(s, 6)
    let best = 0
    for (let i = 0; i < 90; i++) { step(s, i < 2 ? SPECIAL : 0, 0); best = Math.max(best, s.fighters[1].combo) }
    expect(best).toBe(3)
    expect(HP - s.fighters[1].hp).toBe(35 + 80 + Math.round(65 * 0.8))
  })
  it('角落連打輕拳無法無限連', () => {
    const s = ready('flash', 'mochi', 75)
    s.fighters[0].x = 1370; s.fighters[1].x = 1455
    let best = 0
    for (let i = 0; i < 900 && s.phase === 'fight'; i++) {
      step(s, (i % 4 < 2 ? LIGHT : 0) | RIGHT, 0); best = Math.max(best, s.fighters[1].combo)
    }
    expect(best).toBeLessThan(9)
  })

  /** 每打中一下就按下一招；waits 是某一招要多等幾格才按 */
  const chain = (a: CharId, b: CharId, keys: number[], waits: Record<number, number> = {}, corner = false, dist = 80) => {
    const s = ready(a, b, dist), o = s.fighters[1]
    if (corner) { o.x = 1455; s.fighters[0].x = 1455 - dist }
    let k = 0, wait = 0, hold = 0, bits = 0, best = 0, lost = 0
    for (let i = 0; i < 320 && o.combo >= best; i++) {
      if (hold > 0) hold--
      else {
        bits = 0
        if (k < keys.length && o.combo >= k && wait++ >= (waits[k] ?? 0)) { bits = keys[k++]; hold = 2; wait = 0 }
      }
      step(s, bits, 0)
      if (o.combo > best) { best = o.combo; lost = o.maxHp - o.hp }
    }
    return { best, lost: lost / o.maxHp, s }
  }
  const ALL = Object.keys(CHARS) as CharId[], SWEEP = HEAVY | DOWN
  for (const id of ALL) {
    it(`${id} 貼近時打得出 5 下和滑鏟追打 6 下，傷害不超過上限`, () => {
      for (const foe of ALL) {
        const five = chain(id, foe, [LIGHT, LIGHT, LIGHT, HEAVY, SPECIAL])
        const six = chain(id, foe, [LIGHT, LIGHT, LIGHT, SWEEP, LIGHT, SPECIAL], { 4: 20 })
        expect(five.best, foe).toBeGreaterThanOrEqual(5)
        expect(six.best, foe).toBeGreaterThanOrEqual(6)
        for (const r of [five, six]) { expect(r.lost, foe).toBeGreaterThan(0.14); expect(r.lost, foe).toBeLessThan(0.26) }
      }
    })
    it(`${id} 只按輕攻擊最多 3 下，角落也不能一直挑空`, () => {
      for (const corner of [false, true]) {
        for (const g of [0, 6, 12, 18]) {
          const w = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i, g]))
          expect(chain(id, 'mochi', Array(12).fill(LIGHT), w, corner).best).toBeLessThanOrEqual(3)
          expect(chain(id, 'mochi', Array(12).fill(SWEEP), w, corner).best).toBeLessThanOrEqual(5)
        }
      }
    })
  }
  it('輕攻擊被防住就不能直接再接輕攻擊', () => {
    const count = (guard: number) => {
      const s = ready(); let n = 0
      for (let i = 0; i < 16; i++) { step(s, i % 4 < 2 ? LIGHT : 0, guard); n += s.events.filter(e => e.type === 'swing' && e.who === 0).length }
      return n
    }
    expect(count(0)).toBe(2)
    expect(count(RIGHT)).toBe(1)
  })
  it('命中停頓時按下＋重，提早放開下也會出滑鏟', () => {
    const s = ready('mochi', 'mochi', 80)
    while (!s.hitstop) step(s, s.fighters[0].move ? 0 : LIGHT, 0)
    run(s, 2, SWEEP); run(s, 8)
    expect(s.fighters[0].move).toBe('crH')
  })
  it('滑鏟打中才會提早收招，揮空和被防的破綻一樣大', () => {
    const busy = (dist: number, guard: number) => {
      const s = ready('mochi', 'mochi', dist); run(s, 2, SWEEP, guard)
      let n = 0
      while (s.fighters[0].state === 'attack') { const f = s.fighters[0].frame; step(s, 0, guard); if (s.fighters[0].frame !== f) n++ }
      return n
    }
    const whiff = busy(400, 0)
    expect(busy(90, RIGHT | DOWN)).toBe(whiff)
    expect(busy(90, 0)).toBeLessThan(whiff - 10)
  })
})

describe('指令', () => {
  it('辨識 ↓↘→ 與 ↓↙←，缺少斜向就不成立', () => {
    expect(quarterCircle([DOWN, DOWN | RIGHT, RIGHT], 1, false)).toBe(true)
    expect(quarterCircle([DOWN, DOWN | LEFT, LEFT], -1, false)).toBe(true)
    expect(quarterCircle([DOWN, DOWN | LEFT, LEFT], 1, true)).toBe(true)
    expect(quarterCircle([DOWN, RIGHT], 1, false)).toBe(false)
  })
  it('傳統指令與特殊鍵都能丟瓜子', () => {
    const a = ready('mochi', 'mochi', 400)
    run(a, 3, DOWN); run(a, 3, DOWN | RIGHT); run(a, 3, RIGHT); run(a, 20, RIGHT | LIGHT)
    expect(a.projectiles[0]?.kind).toBe('seed')
    const b = ready('mochi', 'mochi', 400); run(b, 16, SPECIAL)
    expect(b.projectiles[0]?.kind).toBe('seed')
  })
  it('相反方向互相抵銷', () => expect(clean(LEFT | RIGHT | LIGHT)).toBe(LIGHT))
  it('點兩下前進會衝刺', () => {
    const s = ready('mochi', 'mochi', 400)
    run(s, 3, RIGHT); run(s, 3); run(s, 2, RIGHT)
    expect(s.fighters[0].state).toBe('dash')
  })
  const dash = (dist: number) => { const s = ready('mochi', 'mochi', dist); run(s, 3, RIGHT); run(s, 3); run(s, 2, RIGHT); return s }
  it('衝刺後按住前進會一直跑，放開就停', () => {
    const s = dash(560)
    run(s, 40, RIGHT)
    expect(s.fighters[0].state).toBe('dash')
    run(s, 1); expect(s.fighters[0].state).toBe('idle')
    const tap = dash(560); run(tap, 20); expect(tap.fighters[0].state).toBe('idle')
  })
  it('手機搖桿往前推兩下可以慢一點，往後和太慢的不算', () => {
    const push = (dir: number, gap: number, assist = true) => {
      const s = ready('mochi', 'mochi', 560), p = new ForwardPush()
      for (const [n, d] of [[8, dir], [gap, 0], [6, dir]]) for (let i = 0; i < n; i++) step(s, assist ? p.next(d, s.fighters[0].facing) : d, 0)
      return s.fighters[0].state
    }
    for (const gap of [3, 11, 12, 18, 24]) expect(push(RIGHT, gap)).toBe('dash')
    expect(push(RIGHT, 18, false)).toBe('walkF')
    expect(push(RIGHT, 30)).toBe('walkF')
    expect(push(LEFT, 18)).toBe('walkB')
  })
  it('奔跑中可以跳、蹲、防禦和出招', () => {
    const after = (bits: number) => { const s = dash(560); run(s, 25, RIGHT); run(s, 2, bits); return s.fighters[0].state }
    expect(after(RIGHT | UP)).toBe('prejump')
    expect(after(DOWN)).toBe('crouch')
    expect(after(LEFT)).toBe('walkB')
    expect(after(RIGHT | LIGHT)).toBe('attack')
  })
  it('跑到對手面前會改回走路，不會一路推著人跑', () => {
    const s = dash(300); run(s, 60, RIGHT)
    expect(s.fighters[0].state).toBe('walkF')
  })
  it('必殺技要滿氣，輕重先後差兩格也能發動', () => {
    const s = ready(); run(s, 3, SUPER); expect(s.fighters[0].move).not.toBe('super')
    const t = ready(); t.fighters[0].meter = MAX_METER
    run(t, 2, LIGHT); run(t, 2, LIGHT | HEAVY)
    expect(t.fighters[0].move).toBe('super')
    expect(t.fighters[0].meter).toBe(0)
  })
})

describe('每隻倉鼠的特殊技與必殺技都打得中', () => {
  for (const id of ['mochi', 'flash', 'daifuku', 'pepper'] as const) {
    it.each([['spA', SPECIAL], ['spB', SPECIAL | DOWN], ['super', SUPER]] as const)(`${id} %s`, (name, bits) => {
      const s = ready(id, 'mochi', name === 'spA' && id === 'pepper' ? 300 : 105)
      s.fighters[0].meter = MAX_METER
      const seen = run(s, 4, bits).concat(run(s, 260))
      expect(seen.some(e => e === 'hit1' || e === 'throw0')).toBe(true)
      expect(s.fighters[1].hp).toBeLessThan(HP)
      if (name === 'super') expect(HP - s.fighters[1].hp).toBeGreaterThan(190)
    })
  }
})

describe('命中事件帶有被什麼打中', () => {
  const by = (s: ReturnType<typeof ready>, input: number, n = 90) => {
    const seen = new Set<string | undefined>()
    for (let i = 0; i < n; i++) { step(s, i < 2 ? input : 0, 0); for (const e of s.events) if (e.type === 'hit') seen.add(e.by) }
    return [...seen]
  }
  it('拳腳、飛行道具、摔技、必殺技各不相同', () => {
    expect(by(ready('mochi', 'mochi', 80), LIGHT)).toEqual(['body'])
    expect(by(ready('mochi', 'mochi', 300), SPECIAL)).toEqual(['shot'])
    expect(by(ready('mochi', 'mochi', 80), HEAVY | RIGHT)).toEqual(['throw'])
    for (const c of ['mochi', 'flash'] as const) {
      const s = ready(c, 'mochi', 130); s.fighters[0].meter = MAX_METER
      expect(by(s, SUPER, 200)).toEqual(['super'])
    }
  })
})

describe('回合', () => {
  it('KO 後進入下一回合，贏兩場結束', () => {
    const s = ready()
    s.fighters[1].hp = 1; run(s, 12, LIGHT)
    expect(s.phase).toBe('roundEnd'); expect(s.wins).toEqual([1, 0])
    while (s.phase !== 'fight') step(s, 0, 0)
    expect(s.round).toBe(2); expect(s.fighters[1].hp).toBe(HP)
    s.fighters[0].x = 700; s.fighters[1].x = 790; s.fighters[1].hp = 1
    run(s, 12, LIGHT); run(s, 300)
    expect(s.phase).toBe('matchEnd'); expect(s.matchWinner).toBe(0)
  })
  it('時間到由血量比例高的獲勝', () => {
    const s = ready('mochi', 'daifuku', 300)
    s.fighters[0].hp = 900; s.fighters[1].hp = 950; s.clock = 2
    expect(run(s, 3)).toContain('timeup-1')
    expect(s.wins).toEqual([1, 0])
  })
  it('雙 KO 兩邊都不得分', () => {
    const s = ready(); s.fighters[0].hp = 1; s.fighters[1].hp = 1
    run(s, 12, LIGHT, LIGHT)
    expect(s.roundWinner).toBe(-1); expect(s.wins).toEqual([0, 0])
  })
})

describe('一致性（日後線上對戰的前提）', () => {
  const inputs = Array.from({ length: 4000 }, (_, i) => [Math.imul(i >> 3, 2654435761) >>> 24, Math.imul((i >> 3) + 99, 1597334677) >>> 24])
  it('同樣輸入得到完全相同的狀態，中途複製續跑也一樣', () => {
    const a = ready('pepper', 'flash', 200), b = cloneState(a)
    for (const [x, y] of inputs) step(a, x, y)
    let c = b
    inputs.forEach(([x, y], i) => { step(c, x, y); if (i % 500 === 0) c = cloneState(c) })
    expect(c).toEqual(a)
  })
  it('對戰核心沒有用到不確定的來源', async () => {
    const { readFileSync, readdirSync } = await import('node:fs')
    for (const f of readdirSync('src/sim')) {
      const src = readFileSync(`src/sim/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
      expect(src, f).not.toMatch(/Math\.(random|sin|cos|tan|atan|pow|exp|sqrt)|Date|performance|document|window/)
    }
  })
})

describe('芝麻', () => {
  const HP5 = CHARS.sesame.hp
  it('三個招式都打得中', () => {
    const a = ready('sesame', 'mochi', 330); expect(run(a, 80, SPECIAL)).toContain('hit1')
    const b = ready('sesame', 'mochi', 150); expect(run(b, 40, SPECIAL | DOWN)).toContain('hit1')
    const c = ready('sesame', 'mochi', 300); c.fighters[0].meter = MAX_METER
    run(c, 4, SUPER); run(c, 200)
    // 雪崩要有份量，但不能一次打掉半條命以上
    const lost = HP - c.fighters[1].hp
    expect(lost).toBeGreaterThan(120); expect(lost).toBeLessThan(HP / 2)
  })
  it('震地要蹲防，也可以跳開', () => {
    const quake = (guard: number) => run(ready('sesame', 'mochi', 150), 40, SPECIAL | DOWN, guard)
    expect(quake(RIGHT | DOWN)).toContain('block1')
    expect(quake(RIGHT)).toContain('hit1')
    const s = ready('sesame', 'mochi', 150); run(s, 6, 0, UP)
    expect(run(s, 26, SPECIAL | DOWN, 0)).not.toContain('hit1')
  })
  it('一次撒三顆瓜子，落地前不能再撒', () => {
    const s = ready('sesame', 'mochi', 700); run(s, 16, SPECIAL)
    expect(s.projectiles.map(p => p.kind)).toEqual(['spray', 'spray', 'spray'])
    expect(new Set(s.projectiles.map(p => p.vx)).size).toBe(3)
  })
  it('魔王血量下一回合還在，不指定就是角色本來的血量', () => {
    const s = createMatch('mochi', 'sesame', 1, 1250)
    expect(s.fighters[1]).toMatchObject({ hp: 1250, maxHp: 1250 })
    expect(s.fighters[0].maxHp).toBe(HP)
    while (s.phase !== 'fight') step(s, 0, 0)
    s.fighters[1].hp = 0; step(s, 0, 0)
    while (s.round === 1) step(s, 0, 0)
    expect(s.fighters[1]).toMatchObject({ hp: 1250, maxHp: 1250 })
    expect(createMatch('mochi', 'sesame', 1).fighters[1].hp).toBe(HP5)
  })
})
