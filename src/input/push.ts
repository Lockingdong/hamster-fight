import { DOWN, LEFT, RIGHT, UP } from '../sim/commands'

/** 對戰核心認得的間隔上限；更慢的由這裡補上 */
const NATIVE = 11
/** 搖桿往前推兩下之間最多隔幾格，24 格是 0.4 秒 */
export const PUSH_GAP = 24

/**
 * 手機搖桿推兩下比按鍵慢，所以放寬往前推兩下的時間。
 * 做法是補一次很快的「放開再按」，對戰規則本身不變，鍵盤和電腦對手也不受影響。
 */
export class ForwardPush {
  private gap = 99
  private was = false
  private assist = 0

  next(dir: number, facing: 1 | -1): number {
    const fwd = facing === 1 ? RIGHT : LEFT, on = (dir & (UP | DOWN | LEFT | RIGHT)) === fwd
    if (on && !this.was && this.gap > NATIVE && this.gap <= PUSH_GAP) this.assist = 2
    else if (this.assist > 0 && --this.assist === 1 && on) dir &= ~fwd
    this.gap = on ? 0 : Math.min(99, this.gap + 1)
    this.was = on
    return dir
  }
  reset() { this.gap = 99; this.was = false; this.assist = 0 }
}
