import type { Coat } from './coats'
import { hex, ramp, Sprite, type Blob, type Lock, type Ramp, type V } from './raster'

export type Eye = 'open' | 'shut' | 'hurt' | 'happy' | 'ko'
export type Mouth = 'none' | 'open' | 'bite'

/** 一格的姿勢。原點是腳底中心，面向右，y 往上是負數。 */
export interface PixelPose {
  /** 屁股、胸口：x, y, 半寬, 半高, 旋轉 */
  rump: [number, number, number, number, number?]
  chest: [number, number, number, number, number?]
  head: V
  /** 頭的角度，正數是低頭 */
  tilt: number
  handN: V; handF: V
  footN: V; footF: V
  eye?: Eye
  mouth?: Mouth
  /** 頰囊鼓起，0 到 1 */
  puff?: number
  /** 耳朵往後貼，0 到 1 */
  ears?: number
  /** 頭帶飄動相位與往後飄的力道 */
  wind?: number
  gust?: number
  /** 站立時往側面轉多少，0 是照片的半正面，1 接近側面 */
  turn?: number
  /** 揮爪殘影，或衝撞的速度線 */
  fx?: 'claw' | 'claw2' | 'rush' | 'spit' | 'slide' | 'spin' | 'quake' | 'quake2'
  /** 手擋在臉前面 */
  guard?: boolean
  /** 雙手高舉歡呼：手的左右位置跟著身體寬度算，handN、handF 只用到高度 */
  cheer?: boolean
  /** 不皺眉頭 */
  calm?: boolean
  /** 縮成一顆球 */
  ball?: boolean
  /** 整隻旋轉的弧度與旋轉中心 */
  rot?: number
  pivot?: V
  /** 巨大化倍率 */
  grow?: number
}

const BIG = { w: 330, h: 196, ox: 160, oy: 182 }

export function drawHamster(p: PixelPose, k: Coat): Sprite {
  const size = k.size * (p.grow ?? 1), w = (a: PixelPose['rump']): PixelPose['rump'] => [a[0], a[1], a[2] * k.wide, a[3] * (1 + (k.wide - 1) * 0.5), a[4]]
  const s = new Sprite({ k: size, rot: p.rot ?? 0, pivot: p.pivot ?? [0, -28], ...(size > 1.5 ? BIG : {}) })
  const q = { ...p, rump: w(p.rump), chest: w(p.chest) }
  if (p.ball) drawBall(s, q, k)
  else if (p.chest[0] - p.rump[0] > Math.abs(p.chest[1] - p.rump[1])) drawSide(s, q, k)
  else drawFront(s, q, k)
  return s
}

/** 動作線：畫在描邊之後，不會被描黑 */
function effects(s: Sprite, p: PixelPose) {
  const a = hex('#ffffff'), b = hex('#ffe9a8'), c = hex('#f2b75a')
  const [hx, hy] = p.handF
  if (p.fx === 'claw' || p.fx === 'claw2') {
    // 三道爪痕，中間粗、兩端細
    const up = p.fx === 'claw' ? 1 : -1
    for (const [dx, len] of [[-5, 1.1], [0, 1.3], [5, 1.1]]) for (let q = -len; q < 0.75; q += 0.03) {
      const x = hx - 7 + dx + Math.cos(q) * 17, y = hy + 2 + up * Math.sin(q) * 21, m = 1 - Math.abs((q + 0.2) / 1.2)
      s.set(x, y, a)
      if (m > 0.35) s.set(x - 1, y, b)
      if (m > 0.65) s.set(x - 2, y, c)
    }
  } else if (p.fx === 'rush' || p.fx === 'slide') {
    const [x, y, w] = p.rump, rows = p.fx === 'rush' ? [[-9, 4, 12], [-3, 7, 20], [4, 5, 15], [10, 0, 10]] : [[6, 5, 16], [11, 2, 22], [15, 8, 12]]
    for (const [dy, off, len] of rows)
      for (let i = 0; i < len; i += 0.5) s.set(x - w - off - i, Math.min(-1, y + dy), i < len * 0.4 ? a : i < len * 0.75 ? b : c)
  } else if (p.fx === 'spit') {
    const [x, y] = p.head
    for (const [dy, off, len] of [[-3, 22, 5], [3, 25, 8], [9, 22, 5]]) for (let i = 0; i < len; i += 0.5) s.set(x + off + i, y + dy + (dy - 3) * i * 0.06, i < len / 2 ? b : a)
  } else if (p.fx === 'quake' || p.fx === 'quake2') {
    // 從腳下往前竄的震波：一根根尖刺，越遠越矮
    const big = p.fx === 'quake'
    for (let x = big ? 16 : 34; x < (big ? 66 : 78); x += 0.4) {
      const n = Math.floor(x / 7), u = (x % 7) / 7, tall = (big ? 21 : 13) * (1 - (x - 16) / 80) * (n % 2 ? 1 : 0.6), h = tall * (1 - Math.abs(u - 0.6) / 0.6)
      for (let y = 0; y < h; y += 0.5) s.set(x + y * 0.35, -y, y > h - 3 ? a : y > h * 0.45 ? b : c)
    }
    for (let x = -30; x > (big ? -40 : -48); x -= 0.5) s.set(x, -1 - Math.abs(Math.sin(x)) * 3, b)
  } else if (p.fx === 'spin') {
    const [x, y, w] = p.rump
    for (let i = 0; i < 2; i++) for (let q = 0; q < 1.7; q += 0.03) {
      const g = q + i * Math.PI
      for (let m = 0; m < 1 + q * 1.4; m++) s.set(x + Math.cos(g) * (w + 9 - m), y + Math.sin(g) * (w + 9 - m), q > 1.2 ? a : q > 0.6 ? b : c)
    }
  }
}

/** 頭相對身體的大小 */
const HEAD = 0.9

/** 橢圓邊上的一撮毛。a 是角度（0 朝右、π/2 朝下），毛尖從邊緣往 (dx, dy) 伸出去 */
function lock([x, y, rx, ry]: number[], a: number, dx: number, dy: number, w: number, bend = 0): Lock {
  const c = Math.cos(a), s = Math.sin(a)
  return { x: x + c * rx * 0.72, y: y + s * ry * 0.72, tx: x + c * rx + dx, ty: y + s * ry + dy, w, bend }
}

/** 站立：半正面，照使用者的照片 */
function drawFront(s: Sprite, p: PixelPose, k: Coat) {
  const [hx, hy] = p.head, c = Math.cos(p.tilt), n = Math.sin(p.tilt)
  const at = (u: number, v: number): V => [hx + (u * c - v * n) * HEAD, hy + (u * n + v * c) * HEAD]
  const local = (x: number, y: number): V => [((x - hx) * c + (y - hy) * n) / HEAD, (-(x - hx) * n + (y - hy) * c) / HEAD]
  const puff = p.puff ?? 0, back = p.ears ?? 0, T = p.turn ?? 0.5
  const [rx, ry, rw, rh] = p.rump, [cx, cy, cw, ch] = p.chest
  const rag = (x: number, y: number) => Math.sin(x * 2.3 + y * 1.1) * 0.9 + Math.sin(x * 0.9 - y * 2.1) * 0.7
  const hair = k.strand ?? 1, soft = { blend: 4, fur: 0.2 * hair, gain: 0.6, bias: 0.4 }

  if (k.gear === 'crown') cape(s, k, p, [cx - 3, cy - ch * 0.55], [rx - 2, -2], cw * 0.72, rw + 7)
  // 腳與腿：兩腿分開，中間看得到空隙
  toes(s, p.footF, k, true)
  toes(s, p.footN, k, false)
  const mid = (a: number) => rx + (cx - rx) * a
  const body: Blob[] = [
    { x: rx, y: ry, rx: rw, ry: rh },
    { x: mid(0.5), y: (ry + cy) / 2, rx: (rw + cw) / 2 - 0.5, ry: (rh + ch) / 2 },
    { x: cx, y: cy, rx: cw, ry: ch },
    { x: p.footN[0] - 2.5, y: p.footN[1] - 8.5, rx: 9.4, ry: 8.4, z: rw * 0.98 },
    { x: p.footF[0] - 1.5, y: p.footF[1] - 8.5, rx: 8.4, ry: 8, z: rw * 0.9 },
  ]
  const R = [rx, ry, rw, rh]
  s.mass(body, {
    ...soft, blend: 2.6,
    // 腰帶底下的裙毛
    locks: k.locks ? [lock(R, 2.5, -3.5, 1.5, 5, 1.5), lock(R, 2.05, -3, 1, 4.5, 1), lock(R, 0.64, 3.5, 1.5, 5, -1.5)] : [],
    flow: (x, y) => [x + (y - cy) * 0.08 * Math.sign(x - cx - 3), y + 90],
    pick: (x, y) => {
      const q0 = rag(x, y)
      // 肚子的米白和側面的金色之間是漸層，沒有明顯界線
      const t = Math.max(0, Math.min(1, (cy - y) / (cy - ry || 1))), mx = cx + 3.5 + T * 6 + (rx - cx) * t
      const w = 8 - T * 1.5 + t * 2.5 + q0, d = Math.abs(x - mx)
      if (d < w - Math.max(0, y - ry - 3) * 0.55) return k.belly
      if (k.dapple && spots(x - cx, y - cy, q0)) return k.mark
      return x < mx - 16 ? k.back : k.fur
    },
  })

  // 頭：寬扁的圓，兩側是蓬鬆的頰囊
  const j = (u: number, v: number, a: number, b: number, z?: number): Blob => { const [x, y] = at(u, v); return { x, y, rx: a * HEAD, ry: b * HEAD, rot: p.tilt, z: z && z * HEAD } }
  const head = [
    j(0, -1, 14.4, 11.4), j(-9 + T * 3 - puff, 3.8, 10 + puff * 3, 8.8 + puff * 2.5), j(10.4 - T * 2 + puff, 4, 8.8 - T * 2.4 + puff * 2.5, 8 - T + puff * 2.5),
    j(4.5 + T * 8.5, 4.2 - T * 0.6, 5 + T * 1.2, 4.2 + T * 0.8, 15),
  ]

  // 臉頰兩側垂下來的長毛，跟著頭一起轉
  const ruff = (u: number, v: number, tu: number, tv: number, w: number, bend: number): Lock => { const [x, y] = at(u, v), [tx, ty] = at(tu, tv); return { x, y, tx, ty, w, bend } }
  const ruffs = k.locks ? [
    ruff(-9 + T * 3, 2, -23.5 + T * 3 - puff * 3, 11.5, 6, -1.5), ruff(-7 + T * 3, 5, -15.5 + T * 3 - puff * 3, 18, 5.5, -1.2), ruff(-1 + T * 3, 6, -6 + T * 3, 18, 5, -1),
    ruff(9 - T * 2, 2, 21.5 - T * 2 + puff * 3, 11.5, 5, 1.5), ruff(7 - T * 2, 5, 13.5 - T * 2 + puff * 2, 17, 5, 1.2),
  ] : []

  // 手臂：上臂和身體同一片毛，只露出小手
  const arm = (x0: number, y0: number, hand: V, r0: number, far: boolean) => {
    const ex = x0 + (hand[0] - x0) * 0.35, ey = Math.max(y0, hand[1]) + 1.5
    // 舉手時由粗到細，中段往外鼓一點，像從肩膀往上抬
    const side = Math.sign(hand[0] - x0)
    const b: Blob[] = p.cheer ? Array.from({ length: 13 }, (_, i) => { const u = i / 12, r = r0 - (r0 - 3.6) * u; return { x: x0 + (hand[0] - x0) * u + side * 5 * u * (1 - u), y: y0 + (hand[1] - y0) * u + 5 * u * (1 - u), rx: r, ry: r } })
      : [{ x: x0, y: y0, rx: r0, ry: r0 }, { x: ex, y: ey, rx: r0 * 0.92, ry: r0 * 0.86 }, { x: (ex + hand[0]) / 2, y: (ey + hand[1]) / 2, rx: r0 * 0.7, ry: r0 * 0.62 }, { x: hand[0], y: hand[1], rx: 2.4, ry: 2.2 }]
    // 舉手時手臂在身體外側，胸口不該有影子
    if (!p.cheer) s.shadow(b.map(q => ({ ...q, y: q.y + 1.8 })), [0.8, 0.7, 0.64])
    s.mass(b, { ...soft, blend: p.cheer ? 1 : 2.5, flow: (x, y) => [y, x + 60], pick: (x, y) => (Math.hypot(x - hand[0], y - hand[1]) < 4.2 + rag(x, y) * 0.6 ? k.sock : k.dapple && far ? k.mark : far ? k.back : k.fur) })
    fingers(s, hand, k, far, p.cheer)
  }
  if (k.gear === 'mawashi') belt(s, k, rx + T * 3, ry, rw, (x, y) => [x - rx - T * 3, y - ry - 1], x => Math.abs(x - rx) < rw + 1.5)
  const arms = () => {
    if (p.cheer) {
      // 肩膀在身體兩側、臉頰後面，手往斜上方舉；位置跟著身體胖瘦走，胖的才不會貼到臉
      const mx = cx + T * 4, up = (d: number, hand: V, far: boolean) => arm(mx + d * (cw - 4.5), cy - ch * 0.35, [mx + d * (cw + 7), hand[1]], 6, far)
      up(1, p.handF, true)
      up(-1, p.handN, false)
      return
    }
    arm(cx + cw - 4.6 - T * 2, cy - 0.5, [p.handF[0] + T * 7, p.handF[1]], 5.6 - T * 1.2, true)
    arm(cx - cw + 5 + T * 5, cy - 1, [p.handN[0] + T * 7, p.handN[1]], 6.6, false)
  }
  // 舉手時頭帶尾巴飄在手臂後面，才不會蓋住手
  if (k.gear === 'band' && p.cheer) tails(s, at(-13, -4), p, k.cloth)
  if (!p.guard) arms()

  if (k.gear === 'band' && !p.cheer) tails(s, at(-13, -4), p, k.cloth)
  if (k.gear === 'scarf') {
    tails(s, at(-11, 10), p, k.cloth)
    const [nx, ny] = at(1.5 + T * 3, 10.5)
    s.mass([{ x: nx, y: ny, rx: 13.5, ry: 4.8, rot: p.tilt }, { x: nx + 6, y: ny + 4, rx: 3.6, ry: 5.4 }], { pick: () => k.cloth, blend: 1.5, bias: 0.05 })
  }
  if (k.gear === 'crown') {
    // 披風的領子和金色扣子
    const [nx, ny] = at(1 + T * 3, 11)
    s.mass([{ x: nx - 1, y: ny, rx: 14.5, ry: 4.6, rot: p.tilt }], { pick: () => k.cloth, blend: 1.5, bias: 0.1 })
    s.stamp([nx + 4, ny + 3.5], -2, -2, ['.gg.', 'gwyg', 'gyyd', '.dd.'], { g: GOLD[1], y: GOLD[2], w: GOLD[3], d: GOLD[0] })
  }
  dish(s, at(12 - T * 5 - back, -11 - T * 0.8 + back * 3), k, 0.6 - T * 0.3 + back * 0.5, true)
  dish(s, at(-13 + T * 4 - back, -9.2 - T * 0.8 + back * 3), k, -0.85 + T * 0.4 - back * 0.6, false)
  s.shadow(head.map(b => ({ ...b, y: b.y + 2.2 })), [0.82, 0.72, 0.66])
  if (ruffs.length) s.shadow(ruffs.map(q => ({ x: (q.x + q.tx * 2) / 3, y: (q.y + q.ty * 2) / 3 + 1.5, rx: q.w * 0.6, ry: q.w * 0.7 })), [0.92, 0.86, 0.81])
  s.mass(head, {
    ...soft, locks: ruffs, blend: 3, gain: 0.52, bias: 0.46, fur: 0.17 * hair,
    flow: (x, y) => { const [u, v] = local(x, y), a = Math.atan2(v - 3, u - 4.5 - T * 8); return [a * 9, Math.hypot(u - 4.5 - T * 8, v - 3) + 60] },
    pick: (x, y) => {
      const [u, v] = local(x, y), q = rag(x, y)
      if (k.dapple) {
        const nose = 4.5 + T * 8
        return v > 7.5 + q - puff * 2 || Math.abs(u - nose + v * 0.15) < 2.6 + Math.max(0, v) * 0.55 + q * 0.4 ? k.fur : k.mark
      }
      if (Math.hypot((u - 4.5 - T * 8) / 6.4, (v - 5) / 4.6) < 1 + q * 0.08) return k.belly
      if (v > 7 + q - puff * 2) return k.belly
      return u < -9 ? k.back : k.fur
    },
  })
  if (k.gear === 'band') headband(s, k, local, hx, hy)
  if (k.gear === 'hat') toque(s, k, at, p.tilt, T * 2)
  if (k.gear === 'crown') crown(s, at, p.tilt, T * 2 - 1)
  frontFace(s, p, k, at)
  if (p.guard) arms()
  s.softOutline(0.42)
  effects(s, p)
}

/** 往外張的深灰色薄耳朵 */
function dish(s: Sprite, [x, y]: V, k: Coat, rot: number, far: boolean) {
  const r = (far ? 4.2 : 4.7) * 0.94
  s.mass([{ x, y, rx: r, ry: r * 1.18, rot }], { pick: () => k.ear, gain: 0.5, bias: 0.12 })
  // 上緣一道亮邊，看得出耳朵很薄
  for (let a = 0; a < 6.28; a += 0.1) {
    const u = Math.cos(a) * (r - 0.9), v = Math.sin(a) * (r * 1.18 - 0.9)
    if (v < 1) s.set(x + u * Math.cos(rot) - v * Math.sin(rot), y + u * Math.sin(rot) + v * Math.cos(rot), k.ear[v < -2 ? 4 : 3])
  }
}
function fingers(s: Sprite, [x, y]: V, k: Coat, far: boolean, up = false) {
  const [d, m, l, h] = k.skin, key = { d, m, l, h }
  const rows = far ? ['hhl', 'lhl', 'm.m'] : ['hhl.', 'lhhl', 'lmlm', '.m.d']
  // 舉手時指頭朝上
  if (up) s.stamp([x, y], -1, -2, ['l.l.', 'hlhl', 'lhhl', '.ll.'], key)
  else s.stamp([x, y], -1, -1, rows, key)
}
function toes(s: Sprite, [x, y]: V, k: Coat, far: boolean) {
  const [d, m, l, h] = k.skin, key = { d, m, l, h }
  s.stamp([x, y], -3, -3, far ? ['.lll...', 'llhhll.', 'mlllmlm', '.d.d.d.'] : ['..ll...', '.lhhl..', 'llhhhll', 'mlmlmlm', 'd.d.d..'], key)
}

const INK = hex('#0c0708'), GLINT = hex('#d9d4d2')
/** 小黑珠眼。thin 是轉到側面時遠側那隻，只剩一條 */
function eye(s: Sprite, at: V, kind: Eye, k: Coat, thin: 0 | 1 | 2 | 3) {
  const key: Record<string, typeof INK> = { o: INK, w: GLINT }
  if (k.ring) { key.r = k.ring[0]; key.R = k.ring[1] }
  if (kind === 'open') {
    if (thin === 0) s.stamp(at, -2, -3, ['.rRR.', 'r.oo.r', 'rowoor', 'roooor', 'r.oo.r', '.rrr.'], key)
    else if (thin === 1) s.stamp(at, -2, -3, ['.rR.', 'r.o.r', 'rowor', 'rooor', 'r.o.r', '.rr.'], key)
    else if (thin === 2) s.stamp(at, -2, -3, ['..rR', '.r.o', '.roo', '.roo', '.r.o', '..r.'], key)
    else s.stamp(at, -1, -1, ['.o', '.o'], key)
    return
  }
  const line = k.ring ? { o: k.ring[1] } : { o: INK }
  const art: Record<Exclude<Eye, 'open'>, string[]> = { shut: ['o..o', '.oo.'], hurt: ['oo..', '..oo', 'oo..'], happy: ['.oo.', 'o..o'], ko: ['o.o', '.o.', 'o.o'] }
  const rows = art[kind]
  if (thin < 3) s.stamp(at, thin ? -1 : -2, -1, thin ? rows.map(r => (kind === 'hurt' ? r.split('').reverse().join('').slice(0, 3) : r.slice(0, 3))) : rows, line)
}

function frontFace(s: Sprite, p: PixelPose, k: Coat, at: (u: number, v: number) => V) {
  const T = p.turn ?? 0.5, e = p.eye ?? 'open'
  if (k.brow && !p.calm && e === 'open') {
    // 眉毛往鼻子那邊壓低
    const [x, y] = at(-2.8 + T * 7, -5.6), [a, b] = at(10.6 + T * 4.4, -5.8 + T * 1.6)
    s.stamp([x, y], -3, -1, ['bb....', '.bbbb.', '...bbb'], { b: k.back[0] })
    if (T < 0.75) s.stamp([a, b], -1, -1, ['..b', 'bbb', 'bb.'], { b: k.back[0] })
  }
  eye(s, at(-2.8 + T * 7, -1.2), e, k, 0)
  eye(s, at(10.6 + T * 4.4, -1.6 + T * 1.6), e, k, T > 0.7 ? 3 : T > 0.3 ? 2 : 1)
  // 粉紅鼻子與人中，兩側是淡粉的吻部
  const [d, m, l, h] = k.skin, n = at(5.4 + T * 10.5, 2.4 - T * 0.4)
  s.stamp(n, -3, -2, ['..lll..', '.lhmml.', '.lmmdl.', '...d...', '..d.d..'], { d, m, l, h })
  const mouth = p.mouth ?? 'none'
  if (mouth === 'none') return
  const b = hex('#4a1f1d'), r = hex('#8d2c33'), t = hex('#df7f80'), y = hex('#f7ecd0')
  s.stamp(n, -3, 2, mouth === 'open' ? ['.bbbb.', 'bryyrb', 'brttrb', '.bbbb.'] : ['.bbbbb.', 'bryyyrb', 'brryrrb', 'brtttrb', 'bryyyrb', '.bbbbb.'], { b, r, t, y })
}

/** 花斑：幾塊大小不一的深色毛，位置跟著胸口 */
const SPOTS = [[-13, -1, 6, 5], [15, 6, 5, 7], [-15, 14, 7, 6], [-6, 24, 6, 5], [14, 21, 6, 5], [-24, 6, 6, 5], [-33, -5, 7, 5], [-20, -9, 6, 4]]
/** low 限制只取靠近背部的斑，趴著時才不會被肚子切掉一半 */
const spots = (x: number, y: number, rag: number, low = 99) => SPOTS.some(([a, b, w, h]) => b < low && Math.hypot((x - a) / w, (y - b) / h) < 1 + rag * 0.1)

/** 相撲腰帶。uv 給出沿著身體寬度、高度方向的座標 */
function belt(s: Sprite, k: Coat, cx: number, cy: number, r: number, uv: (x: number, y: number) => V, on: (x: number) => boolean = () => true) {
  s.cloth(cx, cy, r + 8, true, (x, y) => {
    if (!on(x)) return
    const [u, v] = uv(x, y), b = v + 3.5 - (1 - (u / (r + 4)) ** 2) * 4
    if (b >= 0 && b < 7.5) return b < 1.4 ? k.cloth[3] : b < 4.5 ? k.cloth[2] : b < 6.3 ? k.cloth[1] : k.cloth[0]
    // 正面垂下來的布
    if (Math.abs(u - 2) < 4.5 && b >= 7.5 && b < 14) return Math.abs(u - 2) > 3.6 ? k.cloth[0] : Math.floor(u) % 2 ? k.cloth[2] : k.cloth[1]
  })
}

/** 廚師帽：一圈帽帶加上蓬蓬的帽頂 */
function toque(s: Sprite, k: Coat, at: (u: number, v: number) => V, tilt: number, u: number) {
  const j = (a: number, b: number, rx: number, ry: number): Blob => { const [x, y] = at(a + u, b); return { x, y, rx, ry, rot: tilt } }
  s.mass([j(-5, -20, 5, 5), j(1, -22.5, 6, 5.6), j(7, -20, 5, 5), j(1, -17, 7, 5)], { pick: () => k.cloth, blend: 1.2, gain: 0.8, bias: 0.24 })
  s.mass([j(-3, -12.5, 5, 2.8), j(1, -12.2, 6, 3), j(5, -12.5, 5, 2.8)], { pick: () => k.cloth, blend: 1, gain: 0.7, bias: 0.3 })
  for (let i = -6; i <= 8; i += 0.5) { const [x, y] = at(i + u, -14.8); s.set(x, y, k.cloth[1]) }
}

/** 縮成一顆球：滾球衝撞、空中旋轉、翻滾 */
function drawBall(s: Sprite, p: PixelPose, k: Coat) {
  const [cx, cy, r] = p.rump
  const rag = (x: number, y: number) => Math.sin(x * 2.3 + y * 1.1) * 0.9
  dish(s, [cx - 1, cy - r - 0.5], k, -0.2, true)
  s.mass([{ x: cx, y: cy, rx: r, ry: r }, { x: cx + 7, y: cy + 2, rx: r * 0.7, ry: r * 0.72 }], {
    locks: k.locks ? [4, 3.5, 3, 2.5].map(a => lock([cx, cy, r, r], a, -1.5, 2.5, 6, -1.5)) : [],
    blend: 4, fur: 0.24 * (k.strand ?? 1), gain: 0.62, bias: 0.36,
    flow: (x, y) => [Math.hypot(x - cx, y - cy), Math.atan2(y - cy, x - cx) * 14 + 90],
    pick: (x, y) => {
      const u = x - cx, v = y - cy, q = rag(x, y)
      if (Math.hypot((u - 9) / 8, (v - 9) / 7) < 1 + q * 0.08) return k.belly
      if (k.dapple) return Math.hypot((u - 10) / 10, (v + 5) / 8) < 1 + q * 0.06 || spots(u - 8, v + 4, q) ? k.mark : k.fur
      return u < -5 + q ? k.back : k.fur
    },
  })
  const [w1, w2, w3] = [k.cloth[3], k.cloth[2], k.cloth[1]]
  if (k.gear !== 'hat') s.cloth(cx, cy, r + 2, true, (x, y) => {
    const b = k.gear === 'mawashi' ? (x - cx) + 9 + (y - cy) ** 2 * 0.012 : (y - cy) + 14 - (x - cx) * 0.3
    if (b >= 0 && b < (k.gear === 'mawashi' ? 6 : 3.4)) return b < 1.2 ? w1 : b < 2.4 ? w2 : w3
  })
  dish(s, [cx + 6, cy - r + 3.5], k, 0.5, false)
  eye(s, [cx + 13, cy - 3], p.eye ?? 'shut', k, 0)
  const [d, m, l, h] = k.skin
  s.stamp([cx + r - 1, cy + 3], -1, -1, ['lh', 'ml', 'd.'], { d, m, l, h })
  fingers(s, [cx + 12, cy + 10], k, false)
  toes(s, [cx + 3, cy + r - 2], k, false)
  toes(s, [cx + 11, cy + r - 5], k, true)
  s.softOutline(0.42)
  effects(s, p)
}

/** 四腳著地：側面，用在衝刺、蹲下和飛撲 */
function drawSide(s: Sprite, p: PixelPose, k: Coat) {
  const [hx, hy] = p.head, c = Math.cos(p.tilt), n = Math.sin(p.tilt)
  /** 頭部座標轉畫布座標：u 朝鼻子、v 朝下巴 */
  const at = (u: number, v: number): V => [hx + (u * c - v * n) * HEAD, hy + (u * n + v * c) * HEAD]
  const local = (x: number, y: number): V => [((x - hx) * c + (y - hy) * n) / HEAD, (-(x - hx) * n + (y - hy) * c) / HEAD]
  const puff = p.puff ?? 0.15, ears = p.ears ?? 0
  const [rx, ry, rw, rh] = p.rump, [cx, cy, cw, ch] = p.chest
  const len = Math.hypot(cx - rx, cy - ry) || 1, ax = (cx - rx) / len, ay = (cy - ry) / len
  const prone = ax > 0.6
  /** 離脊椎軸線的距離，正數是肚子那一側；站立和四腳著地都適用 */
  const side = (x: number, y: number) => ax * (y - ry) - ay * (x - rx)
  const along = (x: number, y: number) => ax * (x - rx) + ay * (y - ry)

  // 遠側手腳，大半藏在毛裡
  const sh: V = [cx + ax * 4 - ay * 6, cy + ay * 2 + ax * 5]
  s.limb(sh[0], sh[1], p.handF[0], p.handF[1] - 1, 3.4, 2, k.back)
  paw(s, p.handF, k, true, prone)
  s.limb(rx + 7, ry + 6, p.footF[0], p.footF[1] - 2, 5, 3, k.back)
  foot(s, p.footF, k, true)
  ear(s, at(0 - ears * 3, -11.2 + ears * 2), k, ears, true)

  // 頭、頸、身體、大腿是同一團毛，中間沒有脖子也沒有線
  const nx = (cx + hx) / 2, ny = (cy + hy) / 2
  const hip: V = prone ? [rx - 1, ry + 3] : [rx + 1, ry + 5]
  const [mx, my] = at(9.5, 2.6), [qx, qy] = at(-1.5 - puff, 4.5 + puff)
  const blobs: Blob[] = [
    { x: rx, y: ry, rx: rw, ry: rh, rot: p.rump[4] },
    { x: (rx + cx) / 2, y: (ry + cy) / 2, rx: (rw + cw) / 2, ry: (rh + ch) / 2, rot: p.rump[4] },
    { x: cx, y: cy, rx: cw, ry: ch, rot: p.chest[4] },
    { x: nx - (prone ? 0 : 1.5), y: ny, rx: (cw + 11) / 2, ry: (ch + 10) / 2 },
    { x: hip[0], y: hip[1], rx: 9.5, ry: 8.5, z: rw * 1.02 },
    { x: (hip[0] + p.footN[0]) / 2, y: (hip[1] + p.footN[1]) / 2 - 1, rx: 5.5, ry: 5, z: rw * 0.8 },
    { x: p.footN[0] + 1, y: p.footN[1] - 3, rx: 3.6, ry: 3, z: rw * 0.6 },
    { x: hx, y: hy, rx: 13.6 * HEAD, ry: 11.6 * HEAD, rot: p.tilt },
    { x: mx, y: my, rx: 7.4 * HEAD, ry: 6.2 * HEAD, rot: p.tilt },
    { x: qx, y: qy, rx: (13 + puff * 4) * HEAD, ry: (9 + puff * 4) * HEAD, rot: p.tilt, z: 12 + puff * 3 },
  ]
  s.mass(blobs, {
    // 屁股後面一片裙毛，臉頰後面一圈鬃毛，都順著往後垂
    locks: k.locks ? [
      ...[[3.75, -5, 4], [3.2, -5.5, 5], [2.65, -5, 5]].map(([a, dx, dy]) => lock([rx, ry, rw, rh], a, dx, dy, 6.5, -1.5)),
      ...[[-6, 0, -17, 5], [-5, 4, -15, 11], [0, 6, -8, 14.5]].map(([a, b, u, v]): Lock => { const [x, y] = at(a, b), [tx, ty] = at(u - puff * 3, v); return { x, y, tx, ty, w: 5, bend: -1.2 } }),
    ] : [],
    blend: 4.5, fur: 0.3 * (k.strand ?? 1), gain: 0.66, bias: 0.32,
    flow: (x, y) => {
      const [u, v] = local(x, y)
      return Math.hypot(u / 13, v / 11) < 1.1 ? [v + u * 0.25, -u + 40] : [side(x, y) + along(x, y) * 0.12, -along(x, y) + 80]
    },
    pick: (x, y) => {
      const [u, v] = local(x, y), rag = Math.sin(x * 1.9 + y * 0.7) * 0.8
      const inHead = Math.hypot(u / 13.5, v / 12.5) < 1 || Math.hypot((u - 9.5) / 8, (v - 2.6) / 6.6) < 1
      if (inHead) {
        if (k.dapple) return v > 5 + rag || (u > 5 && Math.abs(v - (u - 9) * 0.35 + 1.5) < 2.2) || u < -11 ? k.fur : k.mark
        const cu = u + puff * 2 + (v - 5) * 0.5 + rag * 0.5
        // 臉頰後方的深色斜紋與白色月牙，是黃金鼠的招牌花紋
        if (v > 0.5 && cu > -10.5 && cu < -8) return k.mark
        if (v > 3.4 + rag * 0.4 - Math.max(0, u - 7) * 0.2 && cu >= -8) return k.belly
        return v < -5 + rag ? k.back : k.fur
      }
      const d = side(x, y) + rag
      if (d > (prone ? 7.5 : 5) + Math.max(0, -along(x, y)) * 0.3) return k.belly
      if (k.dapple && spots(x - cx, y - cy, rag, 5)) return k.mark
      return d < -rw * 0.3 ? k.back : k.fur
    },
  })
  if (k.gear === 'band') { tails(s, at(-10, -5), p, k.cloth); headband(s, k, local, hx, hy) }
  if (k.gear === 'mawashi') belt(s, k, rx, ry, rw, (x, y) => [-side(x, y) * 0.9 - 30, -along(x, y) + 4])
  if (k.gear === 'scarf') {
    tails(s, at(-13, -7), p, k.cloth)
    s.cloth(hx - ax * 10, hy - ay * 10, 22, true, (x, y) => {
      const [u, v] = local(x, y), b = u + 15 + v * 0.22 - v * v * 0.012
      if (b >= 0 && b < 6) return b < 1.2 ? k.cloth[1] : b < 3.4 ? k.cloth[3] : b < 5 ? k.cloth[2] : k.cloth[0]
    })
  }
  if (k.gear === 'hat') toque(s, k, at, p.tilt - 0.15, -1.5)
  if (k.gear === 'crown') { mantle(s, k, p, [hx - ax * 9, Math.min(cy - ch, hy - 9)], [rx, ry - rh - 0.5]); crown(s, at, p.tilt - 0.1, -1.5) }
  ear(s, at(-7 - ears * 2.5, -9.4 + ears * 2), k, ears, false)
  face(s, p, k, at)

  foot(s, p.footN, k, false)
  const sn: V = prone ? [cx + 3, cy + 5] : [cx + 5, cy + 1]
  s.limb(sn[0], sn[1], p.handN[0], p.handN[1] - 1, 4, 2.2, k.fur)
  paw(s, p.handN, k, false, prone)

  s.softOutline(0.42)
  whiskers(s, at)
  effects(s, p)
}

function paw(s: Sprite, [x, y]: V, k: Coat, far: boolean, flat: boolean) {
  const [d, m, l, h] = k.skin, key = { d, m, l: far ? m : l, h: far ? l : h }
  s.stamp([x, y], -1, -1, flat ? ['.lh..', 'mllhh', 'd.d.d'] : ['lhh.', 'mllh', '.d.d'], key)
}
function foot(s: Sprite, [x, y]: V, k: Coat, far: boolean) {
  const [d, m, l, h] = k.skin, key = { d, m, l: far ? m : l, h: far ? l : h }
  s.stamp([x, y], -4, -2, ['..llhh...', 'mlllllhh.', '.dd.d.d.d'], key)
}

/** 薄薄的灰色耳朵，邊緣亮、裡面暗 */
function ear(s: Sprite, [x, y]: V, k: Coat, back: number, far: boolean) {
  const rot = -0.35 - back * 0.9
  s.mass([{ x, y, rx: far ? 3.4 : 4, ry: (far ? 4.4 : 5) - back * 1.3, rot }], { pick: () => (far ? k.ear.slice(0, 4) : k.ear), bias: 0.3, gain: 0.7 })
  if (!far) s.mass([{ x: x + 0.8, y: y + 0.9, rx: 2, ry: 3 - back * 0.8, rot }], { pick: () => [k.ear[0], k.ear[1], k.skin[0]] })
}

const GOLD = ramp('#7a4312', '#c9851f', '#ffc52e', '#fff2a0')
/** 用瓶蓋做的王冠，戴得有點歪 */
function crown(s: Sprite, at: (u: number, v: number) => V, tilt: number, u0: number) {
  const [cx, cy] = at(u0, -14), a = tilt + 0.16, c = Math.cos(a), n = Math.sin(a), red = hex('#c42e3a')
  s.cloth(cx, cy, 13, false, (x, y) => {
    const u = (x - cx) * c + (y - cy) * n, v = -(x - cx) * n + (y - cy) * c - u * u * 0.02
    // 三個尖角
    const tip = -8 + Math.abs(((u + 11.7) % 5.2) - 2.6) * 1.9
    if (Math.abs(u) > 7.8 || v > 3 || v < tip) return
    if (v > 0.6) return Math.abs(u % 5) < 0.9 ? red : u > 2 ? GOLD[2] : GOLD[1]
    return v < tip + 1.3 ? GOLD[3] : u < -4 ? GOLD[1] : v > -0.6 ? GOLD[0] : GOLD[2]
  })
}
/** 站立時掛在背後的披風：從肩膀往下越來越寬，下襬跟著風擺 */
function cape(s: Sprite, k: Coat, p: PixelPose, [x0, y0]: V, [x1, y1]: V, w0: number, w1: number) {
  const t = p.wind ?? 0, g = p.gust ?? 0
  s.cloth((x0 + x1) / 2, (y0 + y1) / 2, 48, false, (x, y) => {
    const u = (y - y0) / (y1 - y0)
    if (u < 0 || u > 1.04) return
    const mid = x0 + (x1 - x0) * u - (6 + g * 16) * u * u, half = w0 + (w1 - w0) * Math.sqrt(u), d = (x - mid) / half
    if (Math.abs(d) > 1 + Math.sin(u * 5 + t) * 0.05 * u || u > 0.97 + Math.sin(d * 9 + t) * 0.05) return
    // 直向的皺褶
    const fold = Math.sin(d * 11 + u * 1.5 + t * 0.6)
    return k.cloth[Math.max(0, Math.min(3, Math.round(1.1 + fold * 1.1 - (d > 0.5 ? 0.6 : 0))))]
  })
}
/** 四腳著地時蓋在背上的披風：沿著背脊鋪過去，過了屁股就往後飄 */
function mantle(s: Sprite, k: Coat, p: PixelPose, [x0, y0]: V, [x1, y1]: V) {
  const t = p.wind ?? 0, g = p.gust ?? 0, end = x1 - 23 - g * 9
  s.cloth((x0 + end) / 2, (y0 + y1) / 2 + 6, 56, false, (x, y) => {
    const u = (x0 - x) / (x0 - end), past = Math.max(0, x1 + 2 - x)
    if (u < 0) return
    const m = Math.min(1, (x0 - x) / Math.max(1, x0 - x1)), ease = m * m * (3 - 2 * m)
    // 屁股後面順著圓弧垂下，跑得越快垂得越少
    const top = y0 + (y1 - y0) * ease - Math.sin(m * Math.PI) * 1.2 + past * past * (0.034 - g * 0.03) + Math.sin(u * 7 - t) * 1.4 * u * (past > 0 ? 1 : 0), h = 9 + u * 11
    const v = (y - top) / h
    if (v < 0 || v > 1 + Math.sin(u * 17 + t) * 0.08 || u > 1 + Math.sin(v * 7 + t) * 0.05 - v * 0.1) return
    const fold = Math.sin(v * 7 - u * 4 + t * 0.5)
    return k.cloth[Math.max(0, Math.min(3, Math.round(1.8 + fold * 0.8 - v * 1.3)))]
  })
}

function headband(s: Sprite, k: Coat, local: (x: number, y: number) => V, hx: number, hy: number) {
  s.cloth(hx, hy, 18, false, (x, y) => {
    const [u, v] = local(x, y), b = v - (-7 + u * u * 0.012 - u * 0.06)
    if (Math.hypot(u / 14.2, v / 12.2) > 1 || b < 0 || b >= 3) return
    return u < -7 ? k.cloth[0] : b < 1 ? k.cloth[3] : b < 2 ? k.cloth[2] : k.cloth[1]
  })
}
/** 頭帶或圍巾往後飄的兩條布 */
function tails(s: Sprite, [x, y]: V, p: PixelPose, c: Ramp) {
  const t = p.wind ?? 0, gust = p.gust ?? 0
  for (const [len, ph, dy] of [[13, 1.4, 3], [16, 0, 0]] as const) for (let i = 0; i <= len; i += 0.5) {
    const u = i / len, yy = y + dy * u + (1 - gust) * u * u * 10 + Math.sin(t + ph - u * 4.2) * u * 2.4
    for (let w = 0; w <= 2; w++) s.set(x - i * (0.7 + gust * 0.3), yy + w, w === 2 ? c[0] : w === 0 ? c[dy ? 2 : 3] : c[dy ? 1 : 2])
  }
}

function face(s: Sprite, p: PixelPose, k: Coat, at: (u: number, v: number) => V) {
  eye(s, at(4.5, -1.5), p.eye ?? 'open', k, 0)
  const [d, m, l, h] = k.skin, n = at(15.6, 1.4)
  s.stamp(n, -1, -1, ['lh', 'ml', 'd.'], { d, m, l, h })
  const c = at(12.5, 5.6), red = hex('#6e2028'), b = hex('#3a211c'), w = hex('#efe3c4'), t = hex('#c4686a')
  if (!p.mouth || p.mouth === 'none') s.stamp(c, -2, 0, ['...b', 'bbb.'], { b: k.belly[0] })
  else if (p.mouth === 'open') s.stamp(c, -3, -1, ['..bbbb', '.brrwb', 'brttb.', '.bbb..'], { b, r: red, w, t })
  else s.stamp(c, -3, -2, ['..bbbbb', '.brrwwb', 'brrrwb.', 'brttwb.', '.bbbb..'], { b, r: red, w, t })
}

function whiskers(s: Sprite, at: (u: number, v: number) => V) {
  const col = hex('#d8cbbb')
  for (const [v, e] of [[2.6, -1.5], [3.8, 2.5], [5, 6.5]]) {
    const [x0, y0] = at(12, v), [x1, y1] = at(20, v + e - 1)
    s.line(x0 + (x1 - x0) * 0.45, y0 + (y1 - y0) * 0.45, x1, y1, col)
  }
}
