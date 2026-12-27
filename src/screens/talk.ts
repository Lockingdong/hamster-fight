import { CHAR_IDS, type CharId } from '../fighters'
import { bake } from '../pixel/anim'
import { LOOPS } from '../pixel/clips'
import type { PixelPose } from '../pixel/hamster'
import { spinSeed } from '../render/props'
import { box, oval, rect, type Ctx } from '../render/px'
import { stampHamster, tint } from '../render/scene'
import { drawStage, FLOOR, VIEW_H, type StageId } from '../render/stage'
import { FIELD } from '../render/stages/base'
import type { Line, Mood } from '../story/script'

/** 說話時嘴巴一開一合；表情固定的圖只要烘一次 */
const TALK = LOOPS.idle.frames.map((f): PixelPose => ({ ...f, mouth: 'open' }))
/** 結局的芝麻不再皺眉頭 */
const CALM = LOOPS.idle.frames.map((f): PixelPose => ({ ...f, calm: true })), CALM_TALK = TALK.map((f): PixelPose => ({ ...f, calm: true }))
const ZOOM = 1.5
/** 每個字出現要幾格 */
const PACE = 2

export interface TalkOpts {
  lines: Line[]; stage: StageId
  left: CharId; right?: CharId
  /** 開場是空的瓜子罐；結局是滿的，而且大家都到齊 */
  jar?: 'empty' | 'full'
}

/** 一段劇情的畫面：倉鼠站在場景裡輪流說話。文字框由 ui.ts 顯示 */
export class Talk {
  private t = 0
  private shown = 0
  private i = 0
  constructor(readonly o: TalkOpts) {}

  get line(): Line { return this.o.lines[this.i] }
  /** 目前顯示到的文字 */
  get text() { return this.line[1].slice(0, this.shown) }
  get typing() { return this.shown < this.line[1].length }
  get index() { return this.i }

  /** 還在打字就先整句顯示，否則換下一句；沒有下一句時回傳 false */
  next(): boolean {
    if (this.typing) { this.shown = this.line[1].length; return true }
    if (this.i >= this.o.lines.length - 1) return false
    this.i++
    this.shown = 0
    return true
  }

  tick() {
    this.t++
    if (this.typing && this.t % PACE === 0) this.shown++
  }

  draw(c: Ctx, W: number) {
    const { left, right, stage, jar } = this.o, camX = Math.round((FIELD - W) / 2)
    drawStage(c, stage, camX, W, this.t)
    const mid = W / 2, [who, , mood] = this.line
    if (jar === 'full') {
      // 結局：其他倉鼠也都到齊
      const rest = CHAR_IDS.filter(id => id !== left), up = rest.find(id => id === 'flash') ?? 'mochi', side = rest.filter(id => id !== up)
      // 大隻的站左邊，不會和芝麻擠在一起；最輕的站在瓜子罐上
      if (side[1] === 'daifuku') side.reverse()
      side.forEach((id, k) => this.hamster(c, id, mid + (k ? 128 : -126), k ? -1 : 1, who === null ? 'happy' : undefined, false, k * 13 + 5))
      this.jar(c, mid - 25, true)
      this.hamster(c, up, mid, 1, who === null ? 'happy' : undefined, false, 31, false, 73)
    } else if (jar) this.jar(c, mid + 52, false)
    const pair: [CharId | undefined, number, number][] = [[left, mid - (right ? 62 : 40), 1], [right, mid + 62, -1]]
    for (const [id, x, face] of pair) if (id) this.hamster(c, id, x, face, who === id ? mood : jar === 'full' && who === null ? 'happy' : id === 'sesame' ? this.lastMood(id) : undefined, who !== null && who !== id, face > 0 ? 0 : 23, who === id)
  }

  /** 芝麻認輸之後，沒輪到牠說話時也維持低落 */
  private lastMood(id: CharId): Mood | undefined {
    for (let k = this.i; k >= 0; k--) if (this.o.lines[k][0] === id) return this.o.lines[k][2]
  }

  private hamster(c: Ctx, id: CharId, x: number, face: number, mood: Mood | undefined, dim: boolean, shift: number, speaking = false, high = 0) {
    const loop = mood === 'happy' ? LOOPS.win : mood === 'sad' ? LOOPS.lose : LOOPS.idle, n = Math.floor((this.t + shift) / loop.t) % loop.frames.length
    const chat = speaking && this.typing && (this.t >> 3) % 2 > 0 && !mood
    const calm = id === 'sesame' && this.o.jar === 'full' && !mood
    const b = bake(id, (chat ? (calm ? CALM_TALK : TALK) : calm ? CALM : loop.frames)[n]), y = FLOOR + (speaking ? 2 : 0) - high
    if (!high) { c.globalAlpha = 0.34; oval(c, x, FLOOR + 1, 28, 4, '#32160a'); c.globalAlpha = 1 }
    stampHamster(c, b, x, y, face)
    // 沒在說話的那隻暗下來
    if (dim) { c.globalAlpha = 0.38; stampHamster(c, tint(b, '#1c0a1e'), x, y, face); c.globalAlpha = 1 }
  }

  private jar(c: Ctx, x: number, full: boolean) {
    const y = FLOOR + 2, w = 50, h = 66
    c.globalAlpha = 0.34; oval(c, x + w / 2, y, 30, 4, '#32160a'); c.globalAlpha = 1
    c.globalAlpha = 0.72; rect(c, x + 2, y - h + 2, w - 4, h - 4, '#d5e9e8'); c.globalAlpha = 1
    for (const [a, b, d, e] of [[x + 1, y - h, w - 2, 1], [x + 1, y - 1, w - 2, 1], [x, y - h + 1, 1, h - 2], [x + w - 1, y - h + 1, 1, h - 2]]) rect(c, a, b, d, e, '#3f5a58')
    if (full) {
      rect(c, x + 3, y - h + 14, w - 6, h - 17, '#57443c')
      c.save(); c.beginPath(); c.rect(x + 3, y - h + 11, w - 6, h - 14); c.clip()
      for (let k = 0; k < 42; k++) spinSeed(c, x + 6 + (k % 6) * 8 + (Math.floor(k / 6) % 2) * 4, y - h + 16 + Math.floor(k / 6) * 8, 6, 4, k * 5)
      c.restore()
    } else for (const [a, b] of [[14, 5], [30, 4]]) { rect(c, x + a, y - b, 6, 3, '#2b1710'); rect(c, x + a + 1, y - b + 1, 4, 1, '#f4ead9') }
    rect(c, x + 5, y - h + 5, 3, h - 14, '#ffffff'); rect(c, x + 10, y - h + 5, 1, h - 24, '#f2fbfa')
    if (full) { box(c, x + 2, y - h - 8, w - 4, 10, '#b9804c', '#4f2f1c'); rect(c, x + 4, y - h - 7, w - 8, 2, '#e0ae78') }
    else { box(c, x + w + 6, y - 9, 44, 9, '#b9804c', '#4f2f1c'); rect(c, x + w + 8, y - 8, 40, 2, '#e0ae78') }
  }

  /** 靠近一點看，地板留在文字框上面 */
  crop(W: number) {
    const w = W / ZOOM, h = VIEW_H / ZOOM
    return { x: Math.round((W - w) / 2), y: VIEW_H - h, w, h }
  }
}
