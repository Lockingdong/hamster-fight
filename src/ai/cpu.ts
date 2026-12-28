import { CHARS } from '../fighters'
import type { CharId, MoveId } from '../fighters/types'
import { DOWN, HEAVY, LEFT, LIGHT, RIGHT, SPECIAL, SUPER, UP } from '../sim/commands'
import { rand } from '../sim/rng'
import { MAX_METER, type FState, type MatchState } from '../sim/state'

export type Difficulty = 'easy' | 'normal' | 'hard'

interface Level { delay: number; block: number; combo: number; hits: number; antiAir: number; act: number; punish: number }
/** 0 是簡單、1 是普通、2 是困難，中間的小數是介於兩級之間 */
export type Skill = Difficulty | number
/** delay 是看到對手動作前的延遲格數；hits 是一套連段最少想打幾下，實際會多 0～2 下；其他是機率。 */
const LEVELS: Record<Difficulty, Level> = {
  easy: { delay: 28, block: 0.25, combo: 0.5, hits: 2, antiAir: 0.1, act: 0.4, punish: 0.15 },
  normal: { delay: 20, block: 0.48, combo: 0.7, hits: 3.3, antiAir: 0.3, act: 0.58, punish: 0.35 },
  hard: { delay: 11, block: 0.82, combo: 0.92, hits: 4.7, antiAir: 0.7, act: 0.92, punish: 0.8 },
}

function levelOf(k: Skill): Level {
  if (typeof k !== 'number') return LEVELS[k]
  const all = [LEVELS.easy, LEVELS.normal, LEVELS.hard], v = Math.max(0, Math.min(2, k)), i = Math.min(1, Math.floor(v)), a = all[i], b = all[i + 1]
  const mix = (n: keyof Level) => a[n] + (b[n] - a[n]) * (v - i)
  return { delay: Math.round(mix('delay')), block: mix('block'), combo: mix('combo'), hits: mix('hits'), antiAir: mix('antiAir'), act: mix('act'), punish: mix('punish') }
}

interface Seen {
  x: number; y: number; state: FState; move: MoveId | null; startedAt: number
  shots: { id: number; x: number; y: number; vx: number; trap: boolean }[]
}
interface Plan { bits: number; t: number }

/** 只看延遲過的對手畫面，再輸出和玩家一樣的按鍵；不會讀取玩家當下的輸入。 */
export class Cpu {
  private seen: Seen[] = []
  private plan: Plan[] = []
  private rs: { rng: number }
  private judged = new Set<string>()
  private guardUntil = 0
  private guardLow = false
  private lv: Level
  /** 這套連段想打到幾下；0 是不接 */
  private goal = 0
  /** 目前這一招已經決定過的命中段數 */
  private answered = 0

  constructor(private side: 0 | 1, level: Skill, seed: number) {
    this.lv = levelOf(level)
    this.rs = { rng: seed | 0 }
  }

  private roll(p: number) { return rand(this.rs) < p }
  private between(a: number, b: number) { return Math.floor(a + rand(this.rs) * (b - a)) }

  next(s: MatchState): number {
    if (s.phase !== 'fight') {
      this.seen = []
      // 回合開始先觀望一下，越簡單等越久
      this.plan = [{ bits: 0, t: this.lv.delay * 2 }]
      this.judged.clear()
      this.guardUntil = 0
      return 0
    }
    const o = s.fighters[1 - this.side], me = s.fighters[this.side]
    this.seen.push({
      x: o.x, y: o.y, state: o.state, move: o.move, startedAt: s.frame - o.frame,
      shots: s.projectiles.filter(p => p.owner !== this.side)
        .map(p => ({ id: p.id, x: p.x, y: p.y, vx: p.vx, trap: p.kind === 'trap' })),
    })
    if (this.seen.length > this.lv.delay) this.seen.shift()
    const ob = this.seen[0]
    const fwd = ob.x >= me.x ? RIGHT : LEFT, back = fwd === RIGHT ? LEFT : RIGHT
    const dist = Math.abs(ob.x - me.x)

    if (me.state === 'attack') {
      this.combo(s, fwd)
      return this.advance()
    }
    this.watch(s, ob, me.x, dist, fwd, back)
    if (s.frame < this.guardUntil) return back | (this.guardLow ? DOWN : 0)
    if (me.state === 'hitstun' || me.state === 'blockstun' || me.state === 'getup') {
      this.plan = []
      return this.roll(this.lv.block) ? back | DOWN : 0
    }
    if (!this.plan.length) this.decide(s, ob, dist, fwd, back)
    return this.advance()
  }

  private advance(): number {
    const p = this.plan[0]
    if (!p) return 0
    if (--p.t <= 0) this.plan.shift()
    return p.bits
  }

  private press(bits: number, dir = 0) { this.plan.push({ bits: bits | dir, t: 2 }, { bits: dir, t: 2 }) }

  /** 自己的招式打中時，照這套連段的目標接下一招；每次命中只決定一次 */
  private combo(s: MatchState, fwd: number) {
    const me = s.fighters[this.side], o = s.fighters[1 - this.side]
    if (!me.moveHit || !me.move) { this.answered = 0; return }
    if (this.answered === me.hitMask || this.plan.length) return
    this.answered = me.hitMask
    const m = CHARS[me.char].moves[me.move], kind = m.kind
    if (me.moveHit === 2) {
      // 被防住時偶爾還是會接下去，讓對手有機會懲罰
      if (!this.roll(this.lv.combo)) return
      if (kind === 'light') this.press(HEAVY, this.roll(0.4) ? DOWN : 0)
      else if (kind === 'heavy' && me.move !== 'crH' && this.roll(0.3)) this.finish(me.char, fwd)
      return
    }
    if (o.combo <= 1) this.goal = this.roll(this.lv.combo) ? Math.floor(this.lv.hits + rand(this.rs) * 1.8) : 0
    if (!this.goal) return
    if (me.meter >= MAX_METER && kind !== 'light' && this.roll(0.7)) { this.press(SUPER); return }
    if (o.combo >= this.goal) return
    if (kind === 'light') {
      if (o.state === 'launched') this.finish(me.char, fwd)
      else if (me.lights < Math.min(3, this.goal - 2)) this.press(LIGHT)
      else this.press(HEAVY, this.goal >= 6 || this.goal === 2 && this.roll(0.4) ? DOWN : 0)
    } else if (me.move === 'crH') {
      // 等滑鏟收招再補輕攻擊，追打浮空的對手
      if (this.goal >= 5) { this.plan.push({ bits: 0, t: m.hits[0].stop + 6 }); this.press(LIGHT) }
    } else if (kind === 'heavy') this.finish(me.char, fwd)
  }

  /** 連段最後的特殊技，挑每隻接得上的那一招 */
  private finish(id: CharId, fwd: number) {
    this.press(SPECIAL, (id === 'mochi' || id === 'flash' || id === 'sesame') && this.roll(0.5) ? DOWN : fwd)
  }

  /** 對每個看到的威脅只判斷一次要不要防 */
  private watch(s: MatchState, ob: Seen, x: number, dist: number, fwd: number, back: number) {
    if (ob.state === 'attack' && ob.move && ob.move !== 'throw') {
      const key = `a${ob.startedAt}`
      if (!this.judged.has(key) && dist < 230) {
        this.judged.add(key)
        if (this.roll(this.lv.block)) {
          const air = ob.move === 'airL' || ob.move === 'airH'
          this.guardLow = !air
          this.guardUntil = s.frame + this.between(16, 30)
          this.plan = []
        }
      }
    }
    for (const p of ob.shots) {
      const gap = Math.abs(p.x - x), key = `p${p.id}`
      const coming = p.trap ? gap < 90 : p.vx === 0 ? gap < 90 : (x - p.x) * p.vx > 0 && gap < 190
      if (!coming || this.judged.has(key)) continue
      this.judged.add(key)
      if (!this.roll(this.lv.block + 0.1)) continue
      if (!p.trap && p.vx !== 0 && this.roll(0.35)) this.plan = [{ bits: UP | fwd, t: 6 }, { bits: 0, t: 12 }]
      else if (p.trap && this.roll(0.5)) this.plan = [{ bits: UP | fwd, t: 6 }, { bits: 0, t: 20 }]
      else { this.guardLow = true; this.guardUntil = s.frame + 26; this.plan = [{ bits: back, t: 2 }] }
    }
    if (this.judged.size > 200) this.judged.clear()
  }

  private decide(s: MatchState, ob: Seen, dist: number, fwd: number, back: number) {
    const me = s.fighters[this.side], lv = this.lv, id: CharId = me.char
    if (me.state === 'air') {
      if (dist < 130 && me.vy < 2) this.press(this.roll(0.7) ? HEAVY : LIGHT)
      else this.plan.push({ bits: 0, t: 2 })
      return
    }
    const range = CHARS[id].range
    const down = ob.state === 'knockdown' || ob.state === 'getup' || ob.state === 'launched'

    // 對空
    if (ob.y > 50 && dist < 160 && ob.state !== 'launched') {
      if (this.roll(lv.antiAir)) {
        if (id === 'mochi' || id === 'flash') this.press(SPECIAL, DOWN)
        else this.press(HEAVY)
      } else this.plan.push({ bits: back, t: 14 })
      return
    }
    // 懲罰對手的大空隙
    if (ob.state === 'land' && dist < 130 && this.roll(lv.punish)) { this.press(HEAVY); return }
    if (!this.roll(lv.act)) {
      this.plan.push({ bits: this.roll(0.5) ? back : this.roll(0.5) ? fwd : 0, t: this.between(12, 34) })
      return
    }
    if (me.meter >= MAX_METER && !down && this.roll(0.12) && (dist < 260 || id === 'pepper' || id === 'mochi' || id === 'sesame')) {
      this.press(SUPER)
      return
    }
    if (dist > 300) {
      if (id === 'sesame' && this.roll(0.3)) {
        this.press(SPECIAL)
        this.plan.push({ bits: 0, t: this.between(14, 44) })
      } else if ((id === 'mochi' || id === 'pepper') && this.roll(0.5)) {
        this.press(SPECIAL, id === 'pepper' && dist > 400 ? fwd : 0)
        this.plan.push({ bits: 0, t: this.between(10, 40) })
      } else if (id === 'pepper' && this.roll(0.35)) this.press(SPECIAL, DOWN)
      else if (id === 'daifuku' && this.roll(0.25)) this.press(SPECIAL, fwd)
      else if (this.roll(0.3)) this.plan.push({ bits: UP | fwd, t: 6 }, { bits: 0, t: 10 })
      else if (dist > range && this.roll(0.4)) this.plan.push({ bits: fwd, t: 3 }, { bits: 0, t: 3 }, { bits: fwd, t: this.between(14, 34) })
      else if (dist > range) this.plan.push({ bits: fwd, t: this.between(14, 40) })
      else this.plan.push({ bits: back, t: this.between(8, 24) })
      return
    }
    if (dist > 135) {
      const r = rand(this.rs)
      if (r < 0.2) this.plan.push({ bits: UP | fwd, t: 6 }, { bits: 0, t: 8 })
      else if (r < 0.38) this.press(SPECIAL, id === 'pepper' && this.roll(0.5) || id === 'sesame' && dist < 185 ? DOWN : fwd)
      else if (r < 0.5 && id === 'pepper') this.plan.push({ bits: back, t: this.between(12, 26) })
      else if (r < 0.62) this.plan.push({ bits: fwd, t: 3 }, { bits: 0, t: 3 }, { bits: fwd, t: 4 })
      else if (r < 0.9) this.plan.push({ bits: fwd, t: this.between(8, 20) })
      else this.plan.push({ bits: back, t: this.between(8, 20) })
      return
    }
    if (down) {
      this.plan.push({ bits: this.roll(0.5) ? back : fwd, t: this.between(8, 20) })
      return
    }
    const r = rand(this.rs)
    if (r < 0.3) this.press(LIGHT, this.roll(0.5) ? DOWN : 0)
    else if (r < 0.46) this.press(HEAVY)
    else if (r < 0.58) this.press(HEAVY, DOWN)
    else if (r < 0.74) {
      if (id === 'daifuku' && this.roll(0.6) || id === 'sesame' && this.roll(0.4)) this.press(SPECIAL, DOWN)
      else this.press(HEAVY, fwd)
    } else if (r < 0.8 && id === 'flash') this.press(SPECIAL, DOWN)
    else if (r < 0.9) this.plan.push({ bits: back | DOWN, t: this.between(12, 28) })
    else this.plan.push({ bits: back, t: this.between(8, 22) })
  }
}
