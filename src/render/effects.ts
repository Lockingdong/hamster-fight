import type { MatchState } from '../sim/state'
import { oval, rect, ring, type Ctx } from './px'
import { FLOOR } from './stage'

type Kind = 'spark' | 'dust' | 'star' | 'ring' | 'crumb'
interface Particle { kind: Kind; x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; size: number; col: string; turn: number }
const R = (a: number, b: number) => a + Math.random() * (b - a)

/** 純視覺效果，不影響對戰結果，所以可以用 Math.random。座標是低解析畫面的像素 */
export class Effects {
  private list: Particle[] = []
  shake = 0
  flash = 0

  private add(kind: Kind, x: number, y: number, o: Partial<Particle>) {
    const life = o.life ?? 20
    this.list.push({ kind, x, y, vx: 0, vy: 0, g: 0, size: 3, col: '#fff', turn: Math.random(), ...o, life, max: life })
  }
  private dust(x: number, n: number, size = 4) {
    for (let i = 0; i < n; i++) this.add('dust', x + R(-8, 8), FLOOR - 2, { vx: R(-1.6, 1.6), vy: R(-0.9, -0.1), life: R(14, 26), size: R(size * 0.5, size * 1.2), col: i % 3 ? '#f6e3c0' : '#dcc096' })
  }
  private crumbs(x: number, y: number, n: number, col: string) {
    for (let i = 0; i < n; i++) this.add('crumb', x, y, { vx: R(-2.6, 2.6), vy: R(-3.6, -0.5), g: 0.2, life: R(18, 32), size: i % 3 ? 2 : 3, col })
  }

  consume(s: MatchState) {
    for (const e of s.events) {
      const x = e.x / 2, y = FLOOR - e.y / 2
      switch (e.type) {
        case 'hit':
          this.add('star', x, y, { life: 10 + e.power * 2, size: 12 + e.power * 7, col: e.power > 1 ? '#ff8a2a' : '#ffc52e' })
          for (let i = 0; i < 6 + e.power * 4; i++) { const a = R(0, 6.3), v = R(1.6, 3 + e.power * 1.5); this.add('spark', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(10, 20), size: i % 3 ? 2 : 3, col: i % 2 ? '#fff6cf' : '#ffb52e' }) }
          this.shake = Math.max(this.shake, e.power * 2)
          break
        case 'block':
          this.add('ring', x, y, { life: 13, size: 12, col: '#7fd0ff' })
          for (let i = 0; i < 5; i++) this.add('spark', x, y, { vx: R(-2, 2), vy: R(-2, 2), life: 11, size: 2, col: '#c9ecff' })
          break
        case 'tech': this.add('ring', x, y, { life: 18, size: 20, col: '#ffffff' }); break
        case 'jump': case 'land': this.dust(x, 5); break
        case 'dash': this.dust(x, 8); break
        case 'fall': this.dust(x, 10 + e.power * 6, 4 + e.power * 2); this.shake = Math.max(this.shake, 1.5 + e.power * 2); break
        case 'poof': this.crumbs(x, y, 8, '#c98f4e'); break
        case 'ko': this.shake = 10; this.flash = 9; this.crumbs(x, y, 18, '#ffc52e'); break
      }
    }
  }

  update() {
    this.shake *= 0.86
    if (this.shake < 0.4) this.shake = 0
    if (this.flash > 0) this.flash--
    for (const p of this.list) { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life--; if (p.kind !== 'crumb') { p.vx *= 0.92; p.vy *= 0.92 } }
    this.list = this.list.filter(p => p.life > 0)
  }

  draw(c: Ctx) {
    for (const p of this.list) {
      const k = p.life / p.max, r = Math.round(p.size)
      if (p.kind === 'star') burst(c, p.x, p.y, p.size * (1.2 - k * 0.5), p.turn, k, p.col)
      else if (p.kind === 'ring') ring(c, p.x, p.y, p.size * (1.7 - k), Math.ceil(3 * k), p.col)
      else if (p.kind === 'dust') { const q = p.size * (k > 0.4 ? 1.3 - k * 0.4 : k * 2.4); oval(c, p.x, p.y, q, q, p.col) }
      else if (k > 0.25 || p.life % 2) rect(c, p.x - r / 2, p.y - r / 2, k < 0.4 ? 1 : r, k < 0.4 ? 1 : r, p.col)
    }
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
