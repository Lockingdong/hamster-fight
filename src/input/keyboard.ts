import { DOWN, HEAVY, LEFT, LIGHT, RIGHT, SPECIAL, SUPER, UP } from '../sim/commands'

// 用實體按鍵位置（code）判斷，注音輸入法開著也能操作
const MAP: Record<string, number> = {
  ArrowUp: UP, KeyW: UP, ArrowDown: DOWN, KeyS: DOWN, ArrowLeft: LEFT, KeyA: LEFT, ArrowRight: RIGHT, KeyD: RIGHT,
  KeyJ: LIGHT, KeyK: HEAVY, KeyL: SPECIAL, KeyI: SUPER,
}

export class Keyboard {
  private down = new Set<string>()
  /** 上次讀取後按過的鍵；避免按得太快、在兩格之間放開而漏掉 */
  private tapped = 0

  constructor() {
    addEventListener('keydown', e => {
      if (!(e.code in MAP) || e.metaKey || e.ctrlKey || e.altKey) return
      if (!e.repeat) { this.down.add(e.code); this.tapped |= MAP[e.code] }
    })
    addEventListener('keyup', e => this.down.delete(e.code))
    addEventListener('blur', () => this.reset())
  }
  read(): number {
    let b = this.tapped
    this.tapped = 0
    for (const k of this.down) b |= MAP[k]
    return b
  }
  reset() { this.down.clear(); this.tapped = 0 }
}
