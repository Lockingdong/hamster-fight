/** 在低解析畫布上畫實心像素的小工具，全部對齊整數格，不產生半透明邊 */
export type Ctx = CanvasRenderingContext2D
export const INK = '#2b1710'

export function rect(c: Ctx, x: number, y: number, w: number, h: number, col: string) {
  c.fillStyle = col
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}
/** 有外框、少掉四個角的方塊 */
export function box(c: Ctx, x: number, y: number, w: number, h: number, fill: string, edge = INK) {
  rect(c, x + 1, y, w - 2, h, edge); rect(c, x, y + 1, w, h - 2, edge)
  rect(c, x + 1, y + 1, w - 2, h - 2, fill)
}
export function oval(c: Ctx, cx: number, cy: number, rx: number, ry: number, col: string) {
  c.fillStyle = col
  for (let y = -Math.ceil(ry); y <= ry; y++) {
    const q = 1 - (y / (ry + 0.3)) ** 2
    if (q <= 0) continue
    const w = Math.round(rx * Math.sqrt(q))
    c.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1)
  }
}
export function ring(c: Ctx, cx: number, cy: number, r: number, w: number, col: string) {
  c.fillStyle = col
  const R = Math.ceil(r)
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d = Math.hypot(x, y)
    if (d <= r && d > r - w) c.fillRect(Math.round(cx) + x, Math.round(cy) + y, 1, 1)
  }
}
export function line(c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, col: string) {
  c.fillStyle = col
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), o = Math.floor(w / 2)
  for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n) - o, Math.round(y0 + (y1 - y0) * i / n) - o, w, w)
}
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
/** 由上到下的漸層，用網點混色而不是平滑過渡 */
export function dither(c: Ctx, x: number, y: number, w: number, h: number, cols: string[]) {
  for (let j = 0; j < h; j++) {
    const t = j / h * (cols.length - 1), i = Math.floor(t), f = t - i
    rect(c, x, y + j, w, 1, cols[i])
    c.fillStyle = cols[Math.min(cols.length - 1, i + 1)]
    for (let k = 0; k < w; k++) if ((BAYER[(y + j) & 3][(x + k) & 3] + 0.5) / 16 < f) c.fillRect(x + k, y + j, 1, 1)
  }
}
/** 字元圖：每個字元對應一個顏色，. 是不畫。x, y 是中心 */
export function art(c: Ctx, x: number, y: number, rows: string[], key: Record<string, string>, flip = false) {
  const w = Math.max(...rows.map(r => r.length)), l = Math.round(x - w / 2), t = Math.round(y - rows.length / 2)
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (key[ch]) { c.fillStyle = key[ch]; c.fillRect(l + (flip ? w - 1 - i : i), t + j, 1, 1) } }))
}

// ---- 文字 ----

export const FONT = '"Yuanti TC","PingFang TC","Microsoft JhengHei","Noto Sans TC",system-ui,sans-serif'
/** 小字筆畫要細，粗體縮成像素會糊成一團 */
const SMALL = '"PingFang TC","Microsoft JhengHei","Noto Sans TC",system-ui,sans-serif'
const texts = new Map<string, HTMLCanvasElement>()

/** 把字變成只有全有或全無的像素，再加上描邊。結果會快取 */
function glyphs(s: string, size: number, fill: string, edge: string | null, bright: string | null): HTMLCanvasElement {
  const id = [s, size, fill, edge, bright].join('|'), old = texts.get(id)
  if (old) return old
  const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true })!, small = size < 20, font = small ? `400 ${size}px ${SMALL}` : `900 ${size}px ${FONT}`
  c.font = font
  const w = cv.width = Math.ceil(c.measureText(s).width) + 6, h = cv.height = Math.ceil(size * 1.3) + 6
  c.font = font; c.textBaseline = 'middle'; c.fillText(s, 3, h / 2)
  const src = c.getImageData(0, 0, w, h).data, on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > (small ? 96 : 118)
  c.clearRect(0, 0, w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (on(x, y)) c.fillStyle = bright && y < h / 2 - size * 0.08 ? bright : fill
    else if (edge && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) || on(x - 1, y - 1) || on(x + 1, y - 1) || on(x, y - 2))) c.fillStyle = edge
    else continue
    c.fillRect(x, y, 1, 1)
  }
  if (texts.size > 200) texts.clear()
  texts.set(id, cv)
  return cv
}
export interface TextOpts { fill?: string; edge?: string | null; bright?: string | null; align?: 'left' | 'center' | 'right'; zoom?: number }
/** y 是文字的垂直中線 */
export function text(c: Ctx, s: string, x: number, y: number, size: number, o: TextOpts = {}) {
  const g = glyphs(s, size, o.fill ?? '#fff3d9', o.edge === undefined ? INK : o.edge, o.bright ?? null), z = o.zoom ?? 1, w = g.width * z, h = g.height * z
  const l = o.align === 'right' ? x - w + 3 * z : o.align === 'center' ? x - w / 2 : x - 3 * z
  c.drawImage(g, Math.round(l), Math.round(y - h / 2), w, h)
}
