import { MAX_METER, type Cmd, type Fighter } from './state'

export const UP = 1, DOWN = 2, LEFT = 4, RIGHT = 8, LIGHT = 16, HEAVY = 32, SPECIAL = 64, SUPER = 128

const HIST = 20
const BUFFER = 8

/** 同時按相反方向視為沒按，避免鍵盤造成無法預期的行為。 */
export function clean(b: number): number {
  if ((b & LEFT) && (b & RIGHT)) b &= ~(LEFT | RIGHT)
  if ((b & UP) && (b & DOWN)) b &= ~(UP | DOWN)
  return b
}

export interface Dir { f: boolean; b: boolean; u: boolean; d: boolean }
export function dirOf(bits: number, facing: 1 | -1): Dir {
  const fwd = facing === 1 ? RIGHT : LEFT, back = facing === 1 ? LEFT : RIGHT
  return { f: !!(bits & fwd), b: !!(bits & back), u: !!(bits & UP), d: !!(bits & DOWN) }
}
export const held = (f: Fighter): number => f.hist.length ? f.hist[f.hist.length - 1] : 0

/** 辨識 ↓↘→（back 為 true 時是 ↓↙←），最近 16 格內依序出現即成立。 */
export function quarterCircle(hist: number[], facing: 1 | -1, back: boolean): boolean {
  let k = 0
  for (let i = Math.max(0, hist.length - 16); i < hist.length && k < 3; i++) {
    const d = dirOf(hist[i], facing), side = back ? d.b : d.f
    if (k === 0 ? d.d && !d.f && !d.b : k === 1 ? d.d && side : !d.d && side) k++
  }
  return k === 3
}

/** 快速點兩下同方向 */
export function doubleTap(f: Fighter, back: boolean): boolean {
  const h = f.hist, n = h.length
  const on = (i: number) => { const d = dirOf(h[i], f.facing); return !d.d && !d.u && (back ? d.b : d.f) }
  if (n < 3 || !on(n - 1) || on(n - 2)) return false
  for (let i = n - 3; i >= Math.max(0, n - 13); i--) if (on(i)) return true
  return false
}

/** 記錄這一格的輸入，並把按鍵轉成可預先輸入的指令。 */
export function recordInput(f: Fighter, bits: number, frozen: boolean): void {
  const prev = held(f)
  f.hist.push(bits)
  if (f.hist.length > HIST) f.hist.shift()
  if (f.cmd && !frozen && --f.cmdT <= 0) f.cmd = null

  const edge = bits & ~prev
  const cmd = resolve(f, bits, edge)
  if (cmd) { f.cmd = cmd; f.cmdT = BUFFER; f.cmdLow = !!(bits & DOWN) }
}

function resolve(f: Fighter, bits: number, edge: number): Cmd | null {
  const both = (bits & LIGHT) && (bits & HEAVY) && (edge & (LIGHT | HEAVY))
  if (((edge & SUPER) || both) && f.meter >= MAX_METER) return 'super'
  if (edge & SPECIAL) {
    const d = dirOf(bits, f.facing)
    return d.d || d.b ? 'spB' : 'spA'
  }
  if (edge & (LIGHT | HEAVY)) {
    if (quarterCircle(f.hist, f.facing, false)) return 'spA'
    if (quarterCircle(f.hist, f.facing, true)) return 'spB'
    return edge & HEAVY ? 'heavy' : 'light'
  }
  return null
}
