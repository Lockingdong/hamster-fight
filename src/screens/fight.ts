import { Cpu, type Skill } from '../ai/cpu'
import { playEvents } from '../audio/sfx'
import { rumble } from '../input/rumble'
import type { CharId } from '../fighters'
import { Hud } from '../render/hud'
import { Scene } from '../render/scene'
import type { StageId } from '../render/stage'
import { createMatch, type MatchState } from '../sim/state'
import { step } from '../sim/step'

export interface FightOpts {
  p1: CharId; p2: CharId; stage: StageId; level: Skill; seed: number
  /** 對手的血量，不給就照角色本來的 */
  hp2?: number
  /** 雙方都由電腦操作，用在標題畫面背景 */
  demo?: boolean
  debug?: boolean
}
const TICK = 1000 / 60

/** 一場對戰：固定 60 格推進邏輯，並把狀態交給畫面 */
export class Fight {
  readonly s: MatchState
  private cpus: (Cpu | null)[]
  private scene: Scene
  private hud = new Hud()
  private acc = 0
  private slow = 0
  private touch = false

  constructor(readonly o: FightOpts) {
    this.s = createMatch(o.p1, o.p2, o.seed, o.hp2)
    this.cpus = [o.demo ? new Cpu(0, 'normal', o.seed + 1) : null, new Cpu(1, o.level, o.seed + 2)]
    this.scene = new Scene(this.s, o.stage, o.debug)
  }

  get over() { return this.s.phase === 'matchEnd' }

  advance(dt: number, read: () => number) {
    // KO 瞬間放慢
    this.acc += Math.min(dt, 100) * (this.slow > 0 ? 0.35 : 1)
    // 螢幕更新率和 60 相近時的微小誤差不該造成某些畫面跑兩格或零格
    while (this.acc >= TICK - 0.6) {
      this.acc = Math.max(0, this.acc - TICK)
      this.tick(read)
    }
  }

  tick(read: () => number) {
    const s = this.s
    const a = this.cpus[0] ? this.cpus[0].next(s) : read()
    const b = this.cpus[1]!.next(s)
    step(s, a, b)
    if (s.events.some(e => e.type === 'ko')) this.slow = 32
    else if (this.slow > 0) this.slow--
    if (!this.o.demo) { playEvents(s); if (this.touch) rumble(s.events) }
    this.scene.update(s)
    this.hud.update(s)
  }

  /** 場景和血條畫在不同圖層，鏡頭拉近時血條大小不變；回傳場景要取的範圍 */
  draw(c: CanvasRenderingContext2D, over: CanvasRenderingContext2D, W: number, insetL: number, insetR: number, touch: boolean) {
    this.touch = touch
    this.scene.close = touch && !this.o.demo
    this.scene.draw(c, this.s, W)
    if (!this.o.demo) this.hud.draw(over, this.s, W, insetL, insetR, this.scene.t, 0, touch)
    return this.scene.crop(this.s, W)
  }
}
