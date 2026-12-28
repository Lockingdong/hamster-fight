import { bake, poseOf, warmUp, type Baked } from '../pixel/anim'
import type { PixelPose } from '../pixel/hamster'
import { CHARS, PROJ } from '../fighters'
import { hurtRect, moveOf, projRect, worldBox, type Rect } from '../sim/collision'
import { STAGE_W, type Fighter, type MatchState } from '../sim/state'
import { Effects } from './effects'
import { TONES } from './energy'
import { drawProjectile } from './props'
import { art, oval, rect, type Ctx } from './px'
import { drawStage, FLOOR, PX, VIEW_H, type StageId } from './stage'

interface Actor { pose: PixelPose; ghosts: { x: number; y: number; pose: PixelPose; facing: number }[] }
const FIELD = STAGE_W / PX
/** 必殺技定格中、還沒出手的人 */
const charging = (s: MatchState) => s.fighters.filter(f => f.state === 'attack' && f.move === 'super' && f.frame === 0)
/** 近景的放大級數，由近到遠；畫面放大倍率是 4 的倍數時，每級都是整數像素 */
const ZOOMS = [1.5, 1.25, 1]
/** 兩隻倉鼠之外要留的寬度，看得到身體和出招 */
const MARGIN = 90
/** 倉鼠身高加上血條要留的高度 */
const HEADROOM = 100
const q = Math.round

/** 把姿勢貼到低解析畫面上；(x, y) 是腳底中心 */
export function stampHamster(c: Ctx, b: Baked, x: number, y: number, facing: number) {
  const { img, v } = b
  if (facing > 0) { c.drawImage(img, q(x) - v.ox, q(y) - v.oy); return }
  c.save(); c.translate(q(x) + v.ox + 1, q(y) - v.oy); c.scale(-1, 1); c.drawImage(img, 0, 0); c.restore()
}

/** 整張塗成單一顏色，用在殘影與受擊閃白 */
const tints = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>()
export function tint(b: Baked, col: string): Baked {
  let m = tints.get(b.img)
  if (!m) tints.set(b.img, m = new Map())
  let cv = m.get(col)
  if (!cv) {
    cv = document.createElement('canvas'); cv.width = b.img.width; cv.height = b.img.height
    const c = cv.getContext('2d')!
    c.drawImage(b.img, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, cv.width, cv.height)
    m.set(col, cv)
  }
  return { img: cv, v: b.v }
}

/** 把對戰狀態畫成畫面；只讀取狀態，不修改 */
export class Scene {
  readonly fx = new Effects()
  t = 0
  private actors: Actor[]
  private cam = FIELD / 2
  /** 手機螢幕小，開啟後兩隻靠近時鏡頭會拉近 */
  close = false
  private zoom = 0
  private lift = 0
  private width = 480
  private froze = false

  constructor(s: MatchState, private stage: StageId, private debug = false) {
    this.actors = s.fighters.map(f => ({ pose: poseOf(f, 0), ghosts: [] }))
    for (const id of new Set(s.fighters.map(f => f.char))) warmUp(id, CHARS[id].moves)
  }

  /** 每個邏輯格呼叫一次 */
  update(s: MatchState) {
    this.t++
    this.fx.consume(s)
    this.energy(s)
    this.fx.update()
    s.fighters.forEach((f, i) => {
      const a = this.actors[i]
      a.pose = poseOf(f, this.t + i * 23)
      if (s.hitstop > 0 || s.freeze > 0) return
      const id = moveOf(f)?.pose
      if ((id === 'lunge' || id === 'flurry' || f.state === 'dash') && this.t % 3 === 0) a.ghosts.push({ x: f.x, y: f.y, pose: a.pose, facing: f.facing })
      if (a.ghosts.length > 4 || (a.ghosts.length && this.t % 4 === 0)) a.ghosts.shift()
    })
    this.cam += ((s.fighters[0].x + s.fighters[1].x) / 2 / PX - this.cam) * 0.14
    this.aim(s)
  }

  /** 集氣、出招時的鬥氣，和飛行道具的尾巴 */
  private energy(s: MatchState) {
    const frozen = s.freeze > 0, at = (f: Fighter) => [f.x / PX, FLOOR - f.y / PX] as const
    if (frozen) for (const f of charging(s)) this.fx.charge(f.char, ...at(f), 1 - s.freeze / 48)
    else if (this.froze) for (const f of charging(s)) this.fx.release(f.char, ...at(f))
    this.froze = frozen
    if (frozen || s.hitstop > 0 || this.t % 2) return
    for (const f of s.fighters) {
      const kind = moveOf(f)?.kind
      if (kind === 'special' || kind === 'super') this.fx.aura(f.char, ...at(f), kind === 'super' ? 2 : 1)
    }
    for (const p of s.projectiles) if (p.kind !== 'trap') this.fx.trail(s.fighters[p.owner].char, p.x / PX, FLOOR - p.y / PX, !!PROJ[p.kind].isSuper)
  }

  private aim(s: MatchState) {
    const [a, b] = s.fighters, need = Math.abs(a.x - b.x) / PX + MARGIN
    // 拉近要多留一點空間才動作，鏡頭才不會在邊界來回跳
    const goal = !this.close ? 1 : ZOOMS.find(z => this.width / z >= need + (z > this.zoom + 0.01 && this.zoom ? 30 : 0)) ?? 1
    this.zoom = !this.zoom || Math.abs(goal - this.zoom) < 0.006 ? goal : this.zoom + (goal - this.zoom) * 0.09
    // 跳高時往上跟，頭才不會跑出畫面
    const h = VIEW_H / this.zoom, top = this.bottom(h) - h
    const over = (room: number) => top - (FLOOR - Math.max(a.y, b.y) / PX - room)
    // 平常只跟到地上那隻的腳還看得見；真的飛很高才讓腳出畫面
    const up = Math.max(0, Math.min(top, Math.max(Math.min(over(HEADROOM), this.bottom(h) - FLOOR - 7), over(76))))
    this.lift += (up - this.lift) * 0.2
  }
  /** 拉近後地板下面少留一點，手機的按鍵本來就會蓋住那裡 */
  private bottom(h: number) { return FLOOR + (VIEW_H - FLOOR) * h / VIEW_H }

  /** 這一格要從低解析畫面裡取哪一塊放到螢幕上 */
  crop(s: MatchState, W: number) {
    this.width = W
    if (!this.zoom) this.aim(s)
    const w = W / this.zoom, h = VIEW_H / this.zoom
    const x = Math.max(0, Math.min(FIELD - w, this.cam - w / 2)) - this.left(W)
    return { x: Math.max(0, Math.min(W - w, q(x))), y: Math.max(0, q(this.bottom(h) - h - this.lift)), w, h }
  }
  private left(W: number) { return q(Math.max(0, Math.min(FIELD - W, this.cam - W / 2))) }

  /** W 是低解析畫面的寬度 */
  draw(c: Ctx, s: MatchState, W: number) {
    const camX = this.left(W)
    c.save()
    if (this.fx.shake) c.translate(q(Math.sin(this.t * 2.1) * this.fx.shake * 0.6), q(Math.cos(this.t * 2.9) * this.fx.shake * 0.5))
    drawStage(c, this.stage, camX, W, this.t)
    if (s.freeze > 0) { c.globalAlpha = 0.66; rect(c, -16, -16, W + 32, VIEW_H + 32, '#1c0a1e'); c.globalAlpha = 1; this.rays(c, s, camX, W) }
    c.translate(-camX, 0)

    c.globalAlpha = 0.34
    for (const f of s.fighters) {
      const k = Math.max(0.35, 1 - f.y / 340) * CHARS[f.char].size
      oval(c, f.x / PX, FLOOR + 1, 25 * k, 4 * k, '#32160a')
    }
    c.globalAlpha = 1
    for (const p of s.projectiles) if (p.kind === 'trap') this.proj(c, p)
    this.fx.drawBack(c)
    // 正在攻擊的一方畫在前面
    const order = s.fighters[0].state === 'attack' && s.fighters[1].state !== 'attack' ? [1, 0] : [0, 1]
    for (const i of order) this.actor(c, s, s.fighters[i], this.actors[i])
    for (const p of s.projectiles) if (p.kind !== 'trap') this.proj(c, p)
    this.fx.draw(c)
    if (this.debug) this.boxes(c, s)
    c.restore()
    if (this.fx.flash > 0) { c.globalAlpha = this.fx.flash / 13; rect(c, 0, 0, W, VIEW_H, '#fffaeb'); c.globalAlpha = 1 }
  }

  private proj(c: Ctx, p: MatchState['projectiles'][number]) { drawProjectile(c, p.kind, p.x / PX, FLOOR - p.y / PX, p.age, p.vx) }

  private actor(c: Ctx, s: MatchState, f: Fighter, a: Actor) {
    const ghost = { mochi: '#ffb35a', flash: '#5fa8ee', daifuku: '#b58ae0', pepper: '#8fdcb8', sesame: '#d0506a' }[f.char]
    a.ghosts.forEach((g, k) => {
      c.globalAlpha = 0.14 + k * 0.09
      stampHamster(c, tint(bake(f.char, g.pose), ghost), g.x / PX, FLOOR - g.y / PX, g.facing)
    })
    c.globalAlpha = 1
    // 命中停頓時受擊方抖動並閃白，打擊感更明顯
    const struck = s.hitstop > 0 && s.freeze === 0 && (f.state === 'hitstun' || f.state === 'launched')
    const jolt = struck ? (s.hitstop % 2 ? 2 : -2) : 0
    if ((f.state === 'getup' || f.invuln > 0) && f.state !== 'attack' && this.t % 6 < 2) return
    const b = bake(f.char, a.pose), x = f.x / PX + jolt, y = FLOOR - f.y / PX
    const kind = moveOf(f)?.kind
    if (kind === 'special' || kind === 'super') this.glow(c, b, x, y, f, kind === 'super' ? 3 : 1)
    stampHamster(c, b, x, y, f.facing)
    if (struck && f.frame <= 1 && s.hitstop % 4 > 1) { c.globalAlpha = 0.75; stampHamster(c, tint(b, '#ffffff'), x, y, f.facing); c.globalAlpha = 1 }
    if (f.state === 'ko') this.dizzy(c, f)
  }

  /** 出招時身體外圈的光，一明一暗地跳動 */
  private glow(c: Ctx, b: Baked, x: number, y: number, f: Fighter, n: number) {
    const tone = TONES[f.char], w = n + (this.t % 6 < 3 ? 1 : 0)
    for (const [r, col] of [[w + 1, tone.lo], [w, tone.mid], [1, tone.hi]] as const)
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) stampHamster(c, tint(b, col), x + dx * r, y + dy * r, f.facing)
  }

  private dizzy(c: Ctx, f: Fighter) {
    for (let i = 0; i < 3; i++) {
      const a = this.t * 0.09 + i * 2.1
      art(c, f.x / PX - f.facing * 24 + Math.cos(a) * 16, FLOOR - 46 + Math.sin(a) * 4, ['..o..', '.oyo.', 'oywyo', '.oyo.', '.o.o.'], { o: '#3a2118', y: '#ffc52e', w: '#fff6cf' })
    }
  }

  /** 必殺技發動時，從角色身上射出的光芒 */
  private rays(c: Ctx, s: MatchState, camX: number, W: number) {
    const f = charging(s)[0]
    if (!f) return
    const tone = TONES[f.char]
    const k = 1 - s.freeze / 48, cx = q(f.x / PX) - camX, cy = q(FLOOR - f.y / PX - 32), spin = k * 0.9
    // 同一列相鄰的同色點合成一段再畫，手機才跟得上
    for (let y = 0; y < VIEW_H; y += 2) {
      let col = '', from = 0
      for (let x = 0; x <= W; x += 2) {
        const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy
        let now = ''
        if (x < W && d2 >= (26 + k * 60) ** 2 && d2 <= (60 + k * 420) ** 2) {
          const a = ((Math.atan2(dy, dx) / Math.PI * 7 + spin * 3) % 1 + 1) % 1
          if (a < 0.3) now = a < 0.12 ? tone.hi : tone.mid
        }
        if (now === col) continue
        if (col) rect(c, from, y, x - from, 2, col)
        col = now; from = x
      }
    }
  }

  private boxes(c: Ctx, s: MatchState) {
    const outline = (r: Rect, col: string) => { c.strokeStyle = col; c.lineWidth = 1; c.strokeRect(q(r.l / PX) + 0.5, q(FLOOR - r.t / PX) + 0.5, q((r.r - r.l) / PX), q((r.t - r.b) / PX)) }
    for (const f of s.fighters) {
      outline(hurtRect(f), '#2fe07a')
      for (const h of moveOf(f)?.hits ?? []) if (f.frame >= h.from && f.frame <= h.to) outline(worldBox(f, h.box), '#ff2a2a')
    }
    for (const p of s.projectiles) outline(projRect(p), '#ff2a2a')
  }
}
