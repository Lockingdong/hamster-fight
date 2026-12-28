import type { CharId } from '../fighters'
import { PROJ } from '../fighters'
import { moveOf } from '../sim/collision'
import type { GameEvent, MatchState } from '../sim/state'
import { auraOf, burstOf, R, TONES, trailOf, type Spec, type Tone } from './energy'
import { line, oval, rect, ring, type Ctx } from './px'
import { FLOOR } from './stage'

type Particle = Required<Spec> & { max: number }
/** 同時最多幾個，手機才不會變慢；超過就先丟最舊的 */
export const MAX_PARTICLES = 260
/** 全螢幕閃光一秒最多兩次，避免誘發光敏性癲癇 */
const FLASH_LIMIT = 2, SECOND = 60

/** 玩家的系統開了「減少動態效果」 */
const quiet = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null

export type Tier = 'light' | 'heavy' | 'special' | 'super' | 'finale'
/** 這一下要用哪一級的效果；e 必須是 hit 事件 */
export function tierOf(e: GameEvent, s: MatchState): Tier {
  const owner = 1 - e.who, f = s.fighters[owner], m = moveOf(f)
  if (e.by === 'super') {
    // 丟東西的必殺技每一下都一樣重：不會再丟、場上也沒有還打得到人的，才算最後一擊。從天上掉的只看頭頂附近
    const near = (p: MatchState['projectiles'][number]) => p.vx !== 0 || Math.abs(p.x - s.fighters[e.who].x) < 50
    const more = s.projectiles.some(p => p.owner === owner && PROJ[p.kind].isSuper && near(p)) || (m?.kind === 'super' && m.spawn?.some(p => p.at > f.frame))
    const melee = m?.kind === 'super' && m.hits.length > 0
    return e.power > 1 || (!melee && !more) ? 'finale' : 'super'
  }
  if (e.by === 'throw') return 'heavy'
  if (e.by === 'shot' || m?.kind === 'special') return 'special'
  return m?.kind === 'heavy' || (!m && e.power > 1) ? 'heavy' : 'light'
}

/** 純視覺效果，不影響對戰結果，所以可以用 Math.random。座標是低解析畫面的像素 */
export class Effects {
  private list: Particle[] = []
  private t = 0
  private flashes: number[] = []
  private focus = { x: 0, y: 0, t: 0, col: '#fff' }
  /** 被摔的人落地時要多一圈震波 */
  private slam: (CharId | null)[] = [null, null]
  shake = 0
  flash = 0

  constructor(private calm = () => !!quiet?.matches) {}

  get count() { return this.list.length }

  private add(...specs: Spec[]) {
    for (const o of specs) {
      const life = Math.round(o.life ?? 20)
      this.list.push({ vx: 0, vy: 0, g: 0, size: 3, col: '#fff', turn: Math.random(), flat: 1, wait: 0, back: false, tone: TONES.mochi, ...o, life, max: life })
    }
    if (this.list.length > MAX_PARTICLES) this.list.splice(0, this.list.length - MAX_PARTICLES)
  }
  private jolt(n: number) { this.shake = Math.max(this.shake, this.calm() ? n * 0.3 : n) }
  private blink(n: number) {
    this.flashes = this.flashes.filter(t => this.t - t < SECOND)
    if (this.calm() || this.flashes.length >= FLASH_LIMIT) return
    this.flashes.push(this.t)
    this.flash = Math.max(this.flash, n)
  }
  private dust(x: number, n: number, size = 4) {
    for (let i = 0; i < n; i++) this.add({ kind: 'dust', x: x + R(-8, 8), y: FLOOR - 2, vx: R(-1.6, 1.6), vy: R(-0.9, -0.1), life: R(14, 26), size: R(size * 0.5, size * 1.2), col: i % 3 ? '#f6e3c0' : '#dcc096' })
  }
  private crumbs(x: number, y: number, n: number, col: string) {
    for (let i = 0; i < n; i++) this.add({ kind: 'crumb', x, y, vx: R(-2.6, 2.6), vy: R(-3.6, -0.5), g: 0.2, life: R(18, 32), size: i % 3 ? 2 : 3, col })
  }
  /** 往外擴散的衝擊波，size 是最大半徑 */
  private wave(x: number, y: number, size: number, tone: Tone, life: number, flat = 1, wait = 0) { this.add({ kind: 'wave', x, y, size, tone, life, flat, wait }) }
  private streaks(x: number, y: number, n: number, size: number, tone: Tone) {
    for (let i = 0; i < n; i++) this.add({ kind: 'streak', x, y, turn: (i + R(0, 0.8)) / n, size: size * R(0.7, 1.2), life: R(8, 13), tone })
  }

  consume(s: MatchState) {
    for (const e of s.events) {
      const x = e.x / 2, y = FLOOR - e.y / 2
      switch (e.type) {
        case 'hit': this.hit(tierOf(e, s), s.fighters[1 - e.who].char, x, y); if (e.by === 'throw') this.slam[e.who] = s.fighters[1 - e.who].char; break
        case 'block': {
          // power 是停頓格數，重攻擊大約 10 以上。維持藍色光圈，和被打中分得開
          this.add({ kind: 'ring', x, y, life: 13, size: e.power >= 10 ? 18 : 14, col: '#7fd0ff' })
          for (let i = 0; i < 7; i++) this.add({ kind: 'spark', x, y, vx: R(-2.4, 2.4), vy: R(-2.4, 2.4), life: 11, size: 2, col: '#c9ecff' })
          break
        }
        case 'tech': this.add({ kind: 'ring', x, y, life: 18, size: 20, col: '#ffffff' }); break
        case 'jump': case 'land': this.dust(x, 5); break
        case 'dash': this.dust(x, 8); break
        case 'fall': {
          this.dust(x, 10 + e.power * 6, 4 + e.power * 2)
          this.jolt(1.5 + e.power * 2)
          const by = this.slam[e.who] ?? null
          if (by || e.power > 1) this.wave(x, FLOOR, 34 + e.power * 14, TONES[by ?? s.fighters[e.who].char], 16, 0.24)
          if (by) this.add(...burstOf(TONES[by], x, FLOOR - 6, 1))
          if (e.who >= 0) this.slam[e.who] = null
          break
        }
        case 'poof': this.crumbs(x, y, 8, '#c98f4e'); break
        case 'ko': this.ko(s.fighters[1 - e.who].char, x, y); break
        case 'roundStart': this.slam = [null, null]; break
      }
    }
  }

  private hit(tier: Tier, by: CharId, x: number, y: number) {
    const tone = TONES[by]
    const [star, sparks, shake] = { light: [20, 10, 2], heavy: [28, 15, 4.5], special: [28, 14, 5.5], super: [20, 8, 3], finale: [36, 22, 9] }[tier]
    this.add({ kind: 'star', x, y, life: 9 + star / 6, size: star, col: tier === 'light' ? '#ffc52e' : tone.lo })
    for (let i = 0; i < sparks; i++) { const a = R(0, 6.3), v = R(1.6, 2.6 + star / 14); this.add({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(10, 20), size: i % 3 ? 2 : 3, col: i % 2 ? '#fff6cf' : tier === 'light' ? '#ffb52e' : tone.mid }) }
    this.jolt(shake)
    switch (tier) {
      case 'light': this.wave(x, y, 24, tone, 10); break
      case 'heavy':
        this.wave(x, y, 50, tone, 14); this.streaks(x, y, 9, 34, tone); this.dust(x, 9, 5)
        this.add(...burstOf(TONES[by], x, y, 1)); break
      case 'special':
        this.wave(x, y, 58, tone, 15); this.streaks(x, y, 8, 38, tone)
        this.add(...burstOf(TONES[by], x, y, 2)); break
      case 'super': this.wave(x, y, 36, tone, 11); this.add(...burstOf(TONES[by], x, y, 1)); break
      case 'finale':
        this.boom(by, x, y); this.blink(7)
        this.focus = { x, y, t: 20, col: tone.hi }
    }
  }
  /** 最大的一種爆炸：兩圈衝擊波、貼地震波、速度線加光刺 */
  private boom(by: CharId, x: number, y: number) {
    const tone = TONES[by]
    this.wave(x, y, 120, tone, 22); this.wave(x, y, 78, tone, 18, 1, 5); this.wave(x, FLOOR, 150, tone, 24, 0.16)
    this.streaks(x, y, 14, 62, tone); this.dust(x, 16, 7)
    this.add(...burstOf(TONES[by], x, y, 3))
  }
  private ko(by: CharId, x: number, y: number) {
    this.boom(by, x, y)
    this.wave(x, y, 170, TONES[by], 26, 1, 9)
    this.jolt(10); this.blink(9)
    this.focus = { x, y, t: 30, col: TONES[by].hi }
    this.crumbs(x, y, 18, '#ffc52e')
  }

  /** 必殺技定格時每格呼叫：k 從 0 到 1，越後面越猛 */
  charge(by: CharId, x: number, y: number, k: number) {
    this.add(...auraOf(TONES[by], x, y, 2 + k * 2.5))
    if (this.t % 9 === 0 && k < 0.85) this.add({ kind: 'pull', x, y: y - 26, life: 13, size: 74 - k * 14, tone: TONES[by], back: true })
    if (this.t % 3 === 0) this.add({ kind: 'rock', x: x + R(-62, 62), y: FLOOR - 1, vy: -R(0.5, 1.1) - k, life: R(20, 36), size: R(2, 4.5), back: true })
    this.jolt(1 + k * 2)
  }
  /** 集氣結束、招式放出去的瞬間 */
  release(by: CharId, x: number, y: number) {
    const tone = TONES[by]
    this.wave(x, y - 26, 130, tone, 20); this.wave(x, FLOOR, 140, tone, 22, 0.16, 2)
    this.streaks(x, y - 26, 12, 54, tone)
    this.add(...burstOf(TONES[by], x, y - 26, 2))
    this.dust(x, 14, 7); this.jolt(7); this.blink(8)
  }
  aura(by: CharId, x: number, y: number, s: number) { this.add(...auraOf(TONES[by], x, y, s)) }
  trail(by: CharId, x: number, y: number, big: boolean) { this.add(...trailOf(TONES[by], x, y, big)) }

  update() {
    this.t++
    this.shake *= 0.86
    if (this.shake < 0.4) this.shake = 0
    if (this.flash > 0) this.flash--
    if (this.focus.t > 0) this.focus.t--
    for (const p of this.list) {
      if (p.wait > 0) { p.wait--; continue }
      p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life--
      if (p.kind !== 'crumb' && p.kind !== 'rock') { p.vx *= 0.92; p.vy *= 0.92 }
    }
    this.list = this.list.filter(p => p.life > 0)
  }

  /** 倉鼠後面的那一層 */
  drawBack(c: Ctx) { for (const p of this.list) if (p.back) paint(c, p) }
  draw(c: Ctx) {
    if (this.focus.t > 0) this.lines(c)
    for (const p of this.list) if (!p.back) paint(c, p)
  }

  /** 集中線：從畫面外往爆點收，中間留空才看得到人 */
  private lines(c: Ctx) {
    const { x, y, t, col } = this.focus, beat = t >> 1
    c.fillStyle = col
    for (let i = 0; i < 30; i++) {
      const a = (i + wobble(i, beat) * 0.4) / 30 * Math.PI * 2, from = 112 + wobble(i + 40, beat) * 46 + (30 - t) * 2, co = Math.cos(a), si = Math.sin(a)
      for (let d = from; d < 400; d += 2) { const w = d > from + 90 ? 3 : d > from + 36 ? 2 : 1; c.fillRect(Math.round(x + co * d), Math.round(y + si * d), w, w) }
    }
  }
}

/** 同樣的參數永遠得到同一個 -1 到 1 的值，形狀才不會每次重畫都亂跳 */
const wobble = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1 }

function paint(c: Ctx, p: Particle) {
  if (p.wait > 0) return
  const k = p.life / p.max, r = Math.round(p.size), o = p.tone
  switch (p.kind) {
    case 'star': burst(c, p.x, p.y, p.size * (1.2 - k * 0.5), p.turn, k, p.col); break
    case 'ring': ring(c, p.x, p.y, p.size * (1.7 - k), Math.ceil(3 * k), p.col); break
    case 'dust': { const q = p.size * (k > 0.4 ? 1.3 - k * 0.4 : k * 2.4); oval(c, p.x, p.y, q, q, p.col); break }
    case 'wave': {
      // 一開始衝得快、後面慢下來，邊緣越來越細
      const q = p.size * (1 - k ** 2.4), w = Math.max(1, p.size * 0.1 * k)
      hoop(c, p.x, p.y, q, q * p.flat, w * 1.7 + 2, o.lo); hoop(c, p.x, p.y, q - 1, (q - 1) * p.flat, w * 1.2 + 1, o.mid)
      if (k > 0.35) hoop(c, p.x, p.y, q - 2, (q - 2) * p.flat, w * 0.6, '#ffffff')
      break
    }
    case 'pull': { const q = p.size * k; hoop(c, p.x, p.y, q, q * p.flat, 2, k > 0.5 ? o.lo : o.mid); break }
    case 'streak': {
      const a = p.turn * Math.PI * 2, d = p.size * (1.7 - k * 1.2), l = p.size * 0.75 * k, co = Math.cos(a), si = Math.sin(a)
      line(c, p.x + co * d, p.y + si * d, p.x + co * (d + l), p.y + si * (d + l), k > 0.5 ? 2 : 1, k > 0.4 ? o.hi : o.mid)
      break
    }
    case 'beam': {
      // 直的光線，兩端都是尖的，消失前只剩一條細線
      const h = Math.round(p.size * Math.min(1, (1 - k) * 4 + 0.3)), w = p.flat ? Math.min(3, p.size / 11) * k : 0, x0 = Math.round(p.x), y0 = Math.round(p.y)
      for (let i = 0; i < h; i++) {
        const q = Math.round(w * Math.sin(i / h * Math.PI))
        if (q > 0) rect(c, x0 - q, y0 - i, q * 2 + 1, 1, o.mid)
      }
      rect(c, x0, y0 - h, 1, h, k > 0.3 ? o.hi : o.mid)
      break
    }
    case 'shard': {
      // 光刺：前端粗亮、尾巴細
      const v = Math.hypot(p.vx, p.vy) || 1, l = p.size * k, ux = p.vx / v, uy = p.vy / v
      line(c, p.x - ux * l, p.y - uy * l, p.x, p.y, 1, o.lo); line(c, p.x - ux * l * 0.6, p.y - uy * l * 0.6, p.x, p.y, k > 0.4 ? 3 : 2, o.mid)
      if (k > 0.35) line(c, p.x - ux * l * 0.35, p.y - uy * l * 0.35, p.x, p.y, 1, o.hi)
      break
    }
    case 'rock': { const q = Math.max(2, Math.round(r * Math.min(1, k * 2))); rect(c, p.x - q / 2 - 1, p.y - q / 2 - 1, q + 2, q + 2, '#3d2f2a'); rect(c, p.x - q / 2, p.y - q / 2, q, q, '#8f7a66'); rect(c, p.x - q / 2, p.y - q / 2, q - 1, 1, '#c9b9a2'); break }
    default: if (k > 0.25 || p.life % 2) rect(c, p.x - r / 2, p.y - r / 2, k < 0.4 ? 1 : r, k < 0.4 ? 1 : r, p.col)
  }
}

/** 空心橢圓。每列只畫左右兩段，再大也不會慢 */
function hoop(c: Ctx, cx: number, cy: number, rx: number, ry: number, w: number, col: string) {
  if (rx < 1 || ry < 1) return
  c.fillStyle = col
  const ix = rx - w, iy = ry - Math.max(1, w * ry / rx), x0 = Math.round(cx), y0 = Math.round(cy)
  for (let y = -Math.floor(ry); y <= ry; y++) {
    const out = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)))
    const inn = ix > 0 && iy > 0 && Math.abs(y) < iy ? Math.round(ix * Math.sqrt(1 - (y / iy) ** 2)) : -1
    if (inn < 0) c.fillRect(x0 - out, y0 + y, out * 2 + 1, 1)
    else { const l = Math.max(1, out - inn); c.fillRect(x0 - out, y0 + y, l, 1); c.fillRect(x0 + out + 1 - l, y0 + y, l, 1) }
  }
}

/** 打中的爆點：放射狀尖角，快結束時中間挖空 */
function burst(c: Ctx, cx: number, cy: number, r: number, turn: number, k: number, col: string) {
  const R0 = Math.ceil(r), x0 = Math.round(cx), y0 = Math.round(cy)
  for (let y = -R0; y <= R0; y++) for (let x = -R0; x <= R0; x++) {
    const d = Math.hypot(x, y), a = (Math.atan2(y, x) / Math.PI * 4 + turn + 8) % 1, edge = r * (0.42 + 0.58 * Math.abs(a - 0.5) * 2)
    if (d > edge || (k < 0.45 && d < edge * (1 - k * 1.6))) continue
    c.fillStyle = d < edge * 0.5 ? '#ffffff' : d < edge * 0.76 ? '#fff0a8' : col
    c.fillRect(x0 + x, y0 + y, 1, 1)
  }
}
