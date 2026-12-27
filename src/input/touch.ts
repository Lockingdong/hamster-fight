import { DOWN, HEAVY, LEFT, LIGHT, RIGHT, SPECIAL, SUPER, UP } from '../sim/commands'
import { ForwardPush } from './push'

const BITS: Record<string, number> = { light: LIGHT, heavy: HEAVY, special: SPECIAL, super: SUPER }
const DEAD = 13, RADIUS = 33

/** 左側浮動搖桿加右側按鈕，支援多指同時操作與手指滑到另一顆按鈕 */
export class Touch {
  private dir = 0
  private push = new ForwardPush()
  private tapped = 0
  private fingers = new Map<number, string>()
  private stickId: number | null = null
  private origin = { x: 0, y: 0 }
  private stick: HTMLElement
  private knob: HTMLElement
  private pads: HTMLElement[]

  constructor(private root: HTMLElement, onPause: () => void) {
    root.innerHTML = `
      <div class="stick-zone"></div>
      <div class="stick"><i></i></div>
      <div class="pads">
        <div class="pad" data-k="light" aria-label="輕攻擊"></div><div class="pad" data-k="heavy" aria-label="重攻擊"></div>
        <div class="pad" data-k="special" aria-label="必殺技"></div><div class="pad" data-k="super" aria-label="超必殺" hidden></div>
      </div>
      <button class="pause-btn" aria-label="暫停">II</button>`
    this.stick = root.querySelector('.stick')!
    this.knob = root.querySelector('.stick i')!
    this.pads = [...root.querySelectorAll<HTMLElement>('.pad')]
    root.querySelector('.pause-btn')!.addEventListener('click', onPause)
    this.home()

    const zone = root.querySelector<HTMLElement>('.stick-zone')!
    zone.addEventListener('pointerdown', e => {
      if (this.stickId !== null) return
      this.stickId = e.pointerId
      zone.setPointerCapture(e.pointerId)
      this.origin = { x: Math.max(54, e.clientX), y: Math.min(innerHeight - 50, e.clientY) }
      this.place(this.origin.x, this.origin.y)
      this.steer(e)
    })
    zone.addEventListener('pointermove', e => { if (e.pointerId === this.stickId) this.steer(e) })
    const end = (e: PointerEvent) => { if (e.pointerId === this.stickId) { this.stickId = null; this.dir = 0; this.home() } }
    zone.addEventListener('pointerup', end)
    zone.addEventListener('pointercancel', end)

    const area = root.querySelector<HTMLElement>('.pads')!
    const hit = (e: PointerEvent, first: boolean) => {
      // 取最近的按鈕，稍微按偏也算數；按鈕畫得小，按得到的範圍還是大的
      let best = '', dist = 62
      for (const p of this.pads) {
        if (p.hidden) continue
        const r = p.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
        if (d < dist) { dist = d; best = p.dataset.k! }
      }
      if (!best && !first) return
      if (best && this.fingers.get(e.pointerId) !== best) this.tapped |= BITS[best]
      this.fingers.set(e.pointerId, best)
      this.paint()
    }
    area.addEventListener('pointerdown', e => { area.setPointerCapture(e.pointerId); hit(e, true) })
    area.addEventListener('pointermove', e => { if (this.fingers.has(e.pointerId)) hit(e, false) })
    const up = (e: PointerEvent) => { this.fingers.delete(e.pointerId); this.paint() }
    area.addEventListener('pointerup', up)
    area.addEventListener('pointercancel', up)
    root.addEventListener('contextmenu', e => e.preventDefault())
    // iOS Safari 需要這個才不會捲動或放大
    root.addEventListener('touchstart', e => { if (!(e.target as HTMLElement).closest('button')) e.preventDefault() }, { passive: false })
  }

  private place(x: number, y: number) { this.stick.style.left = `${x}px`; this.stick.style.top = `${y}px` }
  private home() {
    this.stick.style.left = 'calc(env(safe-area-inset-left) + 74px)'
    this.stick.style.top = 'calc(100% - env(safe-area-inset-bottom) - 66px)'
    this.knob.style.transform = ''
  }
  private steer(e: PointerEvent) {
    const dx = e.clientX - this.origin.x, dy = e.clientY - this.origin.y, len = Math.hypot(dx, dy)
    const k = len > RADIUS ? RADIUS / len : 1
    this.knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`
    this.dir = 0
    if (len < DEAD) return
    const nx = dx / len, ny = dy / len
    // 往上的範圍比較窄，走路時才不會誤跳
    if (nx > 0.38) this.dir |= RIGHT
    if (nx < -0.38) this.dir |= LEFT
    if (ny < -0.55) this.dir |= UP
    if (ny > 0.42) this.dir |= DOWN
  }
  private paint() { for (const p of this.pads) p.classList.toggle('down', [...this.fingers.values()].includes(p.dataset.k!)) }

  read(facing: 1 | -1): number {
    let b = this.push.next(this.dir, facing) | this.tapped
    this.tapped = 0
    for (const k of this.fingers.values()) if (k) b |= BITS[k]
    return b
  }
  show(on: boolean) { if (this.root.hidden === on) { this.root.hidden = !on; if (!on) this.reset() } }
  superReady(on: boolean) { const p = this.pads[3]; if (p.hidden === on) p.hidden = !on }
  reset() { this.dir = 0; this.push.reset(); this.tapped = 0; this.fingers.clear(); this.stickId = null; this.home(); this.paint() }
}
