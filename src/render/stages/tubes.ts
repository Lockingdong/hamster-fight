import { box, dither, line, oval, rect, text, type Ctx } from '../px'
import { BACK, FIELD, layer, rnd, type StageArt } from './base'

type P = [number, number]
/** 折線加上圓角，每 0.5 像素取一點 */
function trace(pts: P[], R = 26): P[] {
  const out: P[] = []
  const go = (a: P, b: P) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2); for (let i = 0; i < n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]) }
  let at = pts[0]
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, d] = [pts[i - 1], pts[i], pts[i + 1]]
    const cut = (q: P): P => { const l = Math.hypot(q[0] - b[0], q[1] - b[1]); return [b[0] + (q[0] - b[0]) * R / l, b[1] + (q[1] - b[1]) * R / l] }
    const s = cut(a), e = cut(d)
    go(at, s)
    for (let k = 0; k < 90; k++) { const t = k / 90, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]) }
    at = e
  }
  go(at, pts[pts.length - 1])
  return out
}

/** 塑膠水管：edge 描邊、dark 暗邊、body 管壁、light 亮面 */
interface Tube { path: P[]; edge: string; dark: string; body: string; light: string; every: number; shift: number }
const R = 14
const TUBES: Tube[] = [
  { path: trace([[60, -20], [60, 168], [420, 168], [420, 104], [612, 104], [612, -20]]), edge: '#1d5a78', dark: '#3a93b8', body: '#7cc8e2', light: '#c4ecf8', every: 760, shift: 380 },
  { path: trace([[-20, 72], [148, 72], [148, 126], [330, 126], [330, 60], [520, 60], [520, 152], [700, 152]]), edge: '#8a3d14', dark: '#d9762c', body: '#f6ab5c', light: '#ffdda8', every: 620, shift: 0 },
]
const normal = (p: P[], i: number): P => {
  const a = p[Math.max(0, i - 2)], b = p[Math.min(p.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  // 一律指向左上方，亮面才會在同一側
  const n: P = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
  return n[0] * -0.4 + n[1] * -1 >= 0 ? n : [-n[0], -n[1]]
}
function pipe(c: Ctx, t: Tube, glass: boolean) {
  const p = t.path
  if (!glass) for (let i = 0; i < p.length; i += 2) oval(c, p[i][0], p[i][1], R + 1, R + 1, t.edge)
  if (glass) c.globalAlpha = 0.2
  p.forEach(([x, y], i) => {
    const [nx, ny] = normal(p, i)
    for (let k = -R; k <= R; k += 0.7) rect(c, x + nx * k, y + ny * k, 1, 1, k < -R * 0.62 ? t.dark : k > R * 0.35 ? t.light : t.body)
  })
  c.globalAlpha = 1
  p.forEach(([x, y], i) => { const [nx, ny] = normal(p, i); rect(c, x + nx * 9, y + ny * 9, 1, 2, '#ffffff') })
  // 接頭：一圈比較粗的環
  for (let i = 90; i < p.length - 40; i += 170) {
    const [x, y] = p[i], [nx, ny] = normal(p, i), tx = -ny, ty = nx
    for (let w = -5; w <= 5; w += 0.5) for (let k = -R - 3; k <= R + 3; k += 0.5) {
      const rim = Math.abs(w) > 4 || Math.abs(k) > R + 2
      rect(c, x + tx * w + nx * k, y + ty * w + ny * k, 1, 1, rim ? t.edge : k < -R * 0.5 ? t.dark : k > R * 0.3 ? t.light : t.body)
    }
  }
}

function back(c: Ctx) {
  dither(c, 0, 0, BACK, 214, ['#b9a7dc', '#cbb9e6', '#dccbec', '#ecdcf0'])
  // 牆上的圓點
  for (let y = 0; y < 8; y++) for (let x = 0; x < 24; x++) oval(c, x * 30 + (y % 2) * 15, 8 + y * 26, 2, 2, (x + y) % 3 ? '#c9b4e2' : '#f4e8f6')
  // 計時板
  box(c, 206, 62, 84, 42, '#3a2c50', '#1d1430'); rect(c, 208, 64, 80, 1, '#6a5688')
  text(c, '00:09', 248, 84, 26, { fill: '#ffd94a', edge: null, align: 'center' })
  for (const x of [222, 272]) { rect(c, x, 104, 3, 100, '#4a3a62'); rect(c, x, 104, 1, 100, '#7a688f') }
  for (const t of TUBES) pipe(c, t, false)
  // 賽道旁的軟墊護欄
  for (let x = 0; x < BACK; x += 34) {
    const red = (x / 34) % 2 > 0
    box(c, x, 184, 34, 24, red ? '#e2604c' : '#fff3d9', '#5a2a30'); rect(c, x + 2, 186, 30, 2, red ? '#ff9a7e' : '#ffffff'); rect(c, x + 2, 202, 30, 3, red ? '#a83a34' : '#d9c2a4')
  }
}

const balls: HTMLCanvasElement[] = []
/** 在水管裡滾過去的球 */
function live(c: Ctx, bx: number, t: number) {
  if (!balls.length) for (let f = 0; f < 8; f++) balls.push(layer(21, 21, g => {
    oval(g, 10, 10, 10, 10, '#4a1115'); oval(g, 10, 10, 9, 9, '#d5402a'); oval(g, 8, 7, 5, 4, '#f5845a')
    const a = f * Math.PI / 8
    line(g, 10 - Math.cos(a) * 8, 10 - Math.sin(a) * 8, 10 + Math.cos(a) * 8, 10 + Math.sin(a) * 8, 3, '#fff3d9')
    rect(g, 6, 4, 3, 2, '#ffffff')
  }))
  for (const p of TUBES) {
    const i = ((t + p.shift) % p.every) * 6
    if (i < p.path.length) { const [x, y] = p.path[i]; c.drawImage(balls[(t >> 2) % 8], Math.round(x) - bx - 10, Math.round(y) - 10) }
  }
  // 上方的三角旗，隨風擺動
  for (let k = 0; k < 24; k++) {
    const x = k * 30 - bx, y = 46 + Math.round(Math.abs(Math.sin(k * Math.PI / 6)) * 10), sway = Math.sin(t * 0.06 + k * 0.8) * 2
    line(c, x, y, x + 30, 46 + Math.round(Math.abs(Math.sin((k + 1) * Math.PI / 6)) * 10), 1, '#5a4672')
    const col = ['#e2604c', '#ffc52e', '#5cc4a0', '#5a9fd0'][k % 4]
    for (let j = 0; j < 13; j++) rect(c, x + 8 + j * 0.5 + sway * j / 13, y + 3 + j, 13 - j, 1, col)
  }
}

function front(c: Ctx) {
  // 橘紅色跑道
  rect(c, 0, 203, FIELD, 67, '#c9654a')
  for (let k = 0; k < 2600; k++) rect(c, Math.floor(rnd(k * 1.3) * FIELD), 206 + Math.floor(rnd(k * 2.7) * 64), 1 + k % 2, 1, k % 3 ? '#b4543c' : '#db7c5c')
  rect(c, 0, 202, FIELD, 1, '#5a2a30'); rect(c, 0, 203, FIELD, 2, '#eb9a78')
  for (const [y, h] of [[212, 1], [234, 2], [258, 3]]) { rect(c, 0, y, FIELD, h, '#fff3d9'); rect(c, 0, y + h, FIELD, 1, '#a34a36') }
  // 黑白格的起跑線，越靠近越寬
  for (const cx of [FIELD / 2]) for (let y = 205; y < 270; y++) {
    const d = (y - 205) / 65, row = Math.floor(Math.sqrt(d) * 7), w = 6 + d * 3
    for (let i = -3; i < 3; i++) rect(c, cx + i * w, y, w + 1, 1, (i + row) & 1 ? '#fff3d9' : '#33232e')
  }
  // 跑道編號
  ;[['1', 223], ['2', 246]].forEach(([n, y]) => { for (const x of [150, 600]) text(c, n as string, x, y as number, 18, { fill: '#fff3d9', edge: null, align: 'center' }) })
}

export const tubes: StageArt = { back, live, mid: c => { for (const t of TUBES) pipe(c, t, true) }, front }
