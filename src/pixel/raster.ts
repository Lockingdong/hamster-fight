/** 低解析度、限定色盤的繪圖器。沒有反鋸齒，每一格都是實心顏色。 */
export type RGB = [number, number, number]
export type Ramp = RGB[]
export type V = [number, number]
export const hex = (s: string): RGB => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)) as RGB
export const ramp = (...c: string[]): Ramp => c.map(hex)

export interface Blob { x: number; y: number; rx: number; ry: number; rot?: number; z?: number }

/** 一撮長毛：從身體裡的根部長到毛尖，w 是根部半寬，bend 是往旁邊彎的量 */
export interface Lock { x: number; y: number; tx: number; ty: number; w: number; bend?: number }

/** 光從前上方來，臉和胸口最亮、背後最暗 */
const L = (() => { const v = [0.3, -0.78, 0.55], n = Math.hypot(...v); return v.map(a => a / n) })()
export const hash = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n) }

export interface View {
  w: number; h: number
  /** 腳底中心在畫布上的位置 */
  ox: number; oy: number
  /** 放大倍率 */
  k: number
  /** 繞著 pivot 旋轉的弧度；先轉骨架再畫，所以不會有旋轉圖片的鋸齒 */
  rot: number; pivot: V
}
export const VIEW: View = { w: 184, h: 116, ox: 88, oy: 106, k: 1, rot: 0, pivot: [0, 0] }

interface MassOpts {
  pick: (x: number, y: number) => Ramp
  blend?: number; fur?: number; gain?: number; bias?: number
  /** 順著毛流的座標：橫向、縱向 */
  flow?: (x: number, y: number) => V
  locks?: Lock[]
}

/** 座標都是「骨架座標」：原點在腳底中心、面向右、y 往上是負數。畫的時候才換算成像素。 */
export class Sprite {
  /** 透明度 0 是沒畫 */
  px: Uint8ClampedArray<ArrayBuffer>
  readonly v: View
  /** 手工點的圖每一格佔幾個像素，巨大化時才會大於 1 */
  private cell: number
  private c: number
  private s: number

  constructor(v: Partial<View> = {}) {
    this.v = { ...VIEW, ...v }
    this.px = new Uint8ClampedArray(this.v.w * this.v.h * 4)
    this.cell = Math.max(1, Math.round(this.v.k))
    this.c = Math.cos(this.v.rot); this.s = Math.sin(this.v.rot)
  }

  /** 骨架座標轉成相對腳底的像素座標 */
  to([x, y]: V): V {
    const { k, pivot: [a, b] } = this.v, u = x - a, w = y - b
    return [(u * this.c - w * this.s + a) * k, (u * this.s + w * this.c + b) * k]
  }
  from(X: number, Y: number): V {
    const { k, pivot: [a, b] } = this.v, u = X / k - a, w = Y / k - b
    return [u * this.c + w * this.s + a, -u * this.s + w * this.c + b]
  }

  private put(X: number, Y: number, c: RGB) {
    const x = X + this.v.ox, y = Y + this.v.oy
    if (x < 0 || y < 0 || x >= this.v.w || y >= this.v.h) return
    const i = (y * this.v.w + x) * 4
    this.px[i] = c[0]; this.px[i + 1] = c[1]; this.px[i + 2] = c[2]; this.px[i + 3] = 255
  }
  private filled(X: number, Y: number) {
    const x = X + this.v.ox, y = Y + this.v.oy
    return x >= 0 && y >= 0 && x < this.v.w && y < this.v.h && this.px[(y * this.v.w + x) * 4 + 3] > 0
  }

  set(x: number, y: number, c: RGB) {
    const [X, Y] = this.to([x, y]).map(Math.round)
    for (let j = 0; j < this.cell; j++) for (let i = 0; i < this.cell; i++) this.put(X + i, Y + j, c)
  }

  /** 走過圓形範圍內的每個像素，(x, y) 是骨架座標 */
  private around(cx: number, cy: number, r: number, fn: (x: number, y: number, X: number, Y: number) => void) {
    const { w, h, ox, oy, k } = this.v, [X, Y] = this.to([cx, cy]), R = r * k + 1
    const x1 = Math.min(w - ox - 1, Math.ceil(X + R)), y1 = Math.min(h - oy - 1, Math.ceil(Y + R))
    for (let q = Math.max(-oy, Math.floor(Y - R)); q <= y1; q++) for (let p = Math.max(-ox, Math.floor(X - R)); p <= x1; p++) {
      const [x, y] = this.from(p, q)
      fn(x, y, p, q)
    }
  }
  private bounds(blobs: Blob[], pad: number): [number, number, number] {
    const l = Math.min(...blobs.map(b => b.x - Math.max(b.rx, b.ry))), r = Math.max(...blobs.map(b => b.x + Math.max(b.rx, b.ry)))
    const t = Math.min(...blobs.map(b => b.y - Math.max(b.rx, b.ry))), b = Math.max(...blobs.map(b => b.y + Math.max(b.rx, b.ry)))
    return [(l + r) / 2, (t + b) / 2, Math.hypot(r - l, b - t) / 2 + pad]
  }

  /** 把幾個橢圓融合成一團有體積的形狀。pick 決定每一格用哪條色階，fur 是毛流的雜訊強度。 */
  mass(blobs: Blob[], o: MassOpts) {
    const k = o.blend ?? 4, fur = o.fur ?? 0, locks = o.locks ?? []
    const pre = blobs.map(b => ({ ...b, c: Math.cos(b.rot ?? 0), s: Math.sin(b.rot ?? 0), m: Math.min(b.rx, b.ry), zz: b.z ?? Math.min(b.rx, b.ry) }))
    let fd = 0
    const depth = (x: number, y: number): number => {
      let d = 1e9, z = -1e9
      for (const b of pre) {
        const dx = x - b.x, dy = y - b.y, u = (dx * b.c + dy * b.s) / b.rx, v = (-dx * b.s + dy * b.c) / b.ry
        const r = Math.hypot(u, v), di = (r - 1) * b.m, zi = r < 1 ? b.zz * Math.sqrt(1 - r * r) : (1 - r) * b.m
        if (d > 1e8) { d = di; z = zi; continue }
        const h = Math.max(0, Math.min(1, 0.5 + (d - di) / (2 * k)))
        d = d + (di - d) * h - k * h * (1 - h)
        const g = Math.max(0, Math.min(1, 0.5 + (zi - z) / (2 * k)))
        z = z + (zi - z) * g + k * 0.6 * g * (1 - g)
      }
      for (const q of locks) {
        const vx = q.tx - q.x, vy = q.ty - q.y, len = Math.hypot(vx, vy), px = x - q.x, py = y - q.y
        const t = (px * vx + py * vy) / (len * len)
        if (t < 0 || t > 1) continue
        const off = Math.abs((py * vx - px * vy) / len - (q.bend ?? 0) * t * t), r = q.w * (1 - t ** 1.6), di = off - r
        const h = Math.max(0, Math.min(1, 0.5 + (d - di) / 3))
        d = d + (di - d) * h - 1.5 * h * (1 - h)
        if (off < r) z = Math.max(z, Math.sqrt(r * r - off * off))
      }
      fd = d
      return z
    }
    const e = 0.8 / this.v.k, [cx, cy, r] = this.bounds([...blobs, ...locks.map(q => ({ x: q.tx, y: q.ty, rx: 1, ry: 1 }))], k)
    this.around(cx, cy, r, (x, y, X, Y) => {
      depth(x, y)
      if (fd >= 0) return
      const lane = o.flow ? o.flow(x, y) : null
      // 法線在畫面座標上算，身體怎麼轉，光都從上面來
      const f = (a: number, b: number) => { const [p, q] = this.from(X + a * 0.8, Y + b * 0.8); return depth(p, q) }
      const nx = (f(-1, 0) - f(1, 0)) / (2 * e), ny = (f(0, -1) - f(0, 1)) / (2 * e), n = Math.hypot(nx, ny, 1)
      let s = (nx * L[0] + ny * L[1] + L[2]) / n
      if (fur && lane) {
        // 一根根順著毛流的細毛：越靠近毛尖越亮。雜訊跟著骨架走，動畫時不會在身上游動
        const a = Math.floor(lane[0] / 1.15), q = (lane[1] + hash(a, 7) * 9) / 5.5, c = Math.floor(q)
        s += (hash(a, c) - 0.5) * fur + (q - c - 0.5) * fur * 0.55
      }
      const rp = o.pick(x, y), t = Math.max(0, Math.min(0.999, (o.bias ?? 0.12) + s * (o.gain ?? 0.92)))
      this.put(X, Y, rp[Math.floor(t * rp.length)])
    })
  }

  /** 把已經畫好的地方壓暗，用來做下巴、手臂底下的陰影 */
  shadow(blobs: Blob[], k: RGB) {
    const [cx, cy, r] = this.bounds(blobs, 0)
    this.around(cx, cy, r, (x, y, X, Y) => {
      if (!this.filled(X, Y) || !blobs.some(b => Math.hypot((x - b.x) / b.rx, (y - b.y) / b.ry) < 1)) return
      const i = ((Y + this.v.oy) * this.v.w + X + this.v.ox) * 4
      for (let c = 0; c < 3; c++) this.px[i + c] *= k[c]
    })
  }

  /** 逐格上色；only 為 true 時只畫在身上已經有顏色的地方，布料才會貼著身體 */
  cloth(cx: number, cy: number, r: number, only: boolean, fn: (x: number, y: number) => RGB | undefined) {
    this.around(cx, cy, r, (x, y, X, Y) => {
      if (only && !this.filled(X, Y)) return
      const c = fn(x, y)
      if (c) this.put(X, Y, c)
    })
  }

  /** 短手短腳：由粗到細的一節 */
  limb(x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, rp: Ramp) {
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2)), b: Blob[] = []
    for (let i = 0; i <= n; i++) { const t = i / n, r = r0 + (r1 - r0) * t; b.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, rx: r, ry: r }) }
    this.mass(b, { pick: () => rp, blend: 1 })
  }

  /** 手工點的小圖：中心在 at，(dx, dy) 是左上角的偏移格數。每個字元對應一個顏色，. 是不畫 */
  stamp(at: V, dx: number, dy: number, rows: string[], key: Record<string, RGB>) {
    const [X, Y] = this.to(at).map(Math.round), n = this.cell, turn = ((Math.round(this.v.rot / (Math.PI / 2)) % 4) + 4) % 4
    rows.forEach((r, j) => [...r].forEach((ch, i) => {
      if (!key[ch]) return
      const a = i + dx, b = j + dy, [p, q] = turn === 0 ? [a, b] : turn === 1 ? [-b, a] : turn === 2 ? [-a, -b] : [b, -a]
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) this.put(X + p * n + x, Y + q * n + y, key[ch])
    }))
  }

  line(x0: number, y0: number, x1: number, y1: number, c: RGB) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * this.v.k))
    for (let i = 0; i <= n; i++) this.set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c)
  }

  /** 用鄰近顏色壓暗來描邊，比純黑線自然 */
  softOutline(k: number) {
    const { w, h, ox, oy } = this.v, src = this.px.slice()
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : src[(y * w + x) * 4 + 3] ? (y * w + x) * 4 : -1)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (at(x, y) >= 0) continue
      const n = [at(x, y + 1), at(x - 1, y), at(x + 1, y), at(x, y - 1)].find(i => i >= 0)
      if (n !== undefined) this.put(x - ox, y - oy, [src[n] * k + 8, src[n + 1] * k + 4, src[n + 2] * k + 6])
    }
  }
}
