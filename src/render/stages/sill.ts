import { box, dither, line, oval, rect, type Ctx } from '../px'
import { BACK, FIELD, rnd, type StageArt } from './base'

/** 三扇窗的位置：x、寬 */
const PANES = [[24, 196], [242, 196], [460, 196]], TOP = 12, H = 158

function back(c: Ctx) {
  // 窗外清晨：天空、遠山、積雪的樹
  dither(c, 0, 0, BACK, 190, ['#6f9ccb', '#8fb9dc', '#b9d6ea', '#f2d9d4', '#ffe6c4'])
  oval(c, 500, 112, 20, 20, '#ffe9b0'); oval(c, 500, 112, 15, 15, '#fff8dc')
  for (let x = 0; x < BACK; x++) {
    const a = 118 + Math.sin(x * 0.018) * 14 + Math.sin(x * 0.05 + 1) * 4, b = 140 + Math.sin(x * 0.024 + 2) * 9
    rect(c, x, a, 1, 80, '#a9c3dc'); rect(c, x, a, 1, 3, '#e4eff8')
    rect(c, x, b, 1, 60, '#d3e3f0'); rect(c, x, b, 1, 3, '#ffffff')
  }
  for (const [x, y, s] of [[66, 150, 1], [120, 156, 0.7], [290, 152, 0.9], [388, 157, 0.7], [560, 150, 1], [628, 156, 0.75]]) {
    rect(c, x - 2, y - 4, 4, 12, '#5b4a50')
    for (let k = 0; k < 3; k++) for (let j = 0; j < 16 * s; j++) {
      const w = (j * 0.85 + 3 + (2 - k) * 4 * s) * s, yy = y - 4 - k * 11 * s - 16 * s + j
      rect(c, x - w, yy, w * 2, 1, j % 5 < 2 ? '#f2f8fc' : '#4f8277')
    }
  }
}

/** 窗外飄雪：每片雪花的位置只由時間決定 */
function live(c: Ctx, bx: number, t: number) {
  for (let k = 0; k < 110; k++) {
    const big = k % 5 === 0, v = big ? 0.62 : 0.3 + rnd(k) * 0.2
    const y = (rnd(k * 3) * 180 + t * v) % 180, x = (rnd(k * 7) * BACK + Math.sin(t * 0.017 + k) * 7 + t * 0.12) % BACK
    rect(c, x - bx, y, big ? 3 : 2, big ? 3 : 2, k % 3 ? '#ffffff' : '#e2eef8')
  }
}

function sunflower(c: Ctx, x: number, y: number, r: number, stem: number) {
  line(c, x, y, x + 3, y + stem, 4, '#2f5a35'); line(c, x, y, x + 3, y + stem, 2, '#5f9a4c')
  for (const [dy, s] of [[stem * 0.45, -1], [stem * 0.65, 1]]) { oval(c, x + 2 + s * 9, y + dy, 9, 5, '#2f5a35'); oval(c, x + 2 + s * 9, y + dy, 8, 4, '#63a052'); rect(c, x + 2 + (s < 0 ? -15 : 3), y + dy, 13, 1, '#8cc46c') }
  for (const [col, q, n] of [['#8a4a12', r + 1.4, 0], ['#ffc52e', r, 0], ['#ffe27a', r * 0.8, 0.22]] as const) for (let a = 0; a < 6.28; a += 0.01) {
    const l = q * (0.72 + 0.28 * Math.abs(Math.sin(a * 7 + n)))
    line(c, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 1, col)
  }
  oval(c, x, y, r * 0.5, r * 0.5, '#4a2614'); oval(c, x, y, r * 0.42, r * 0.42, '#7a4522')
  for (let k = 0; k < 26; k++) { const a = k * 2.4, d = Math.sqrt(k / 26) * r * 0.38; rect(c, x + Math.cos(a) * d, y + Math.sin(a) * d, 1, 1, k % 2 ? '#4a2614' : '#b97a40') }
}
function pot(c: Ctx, x: number, y: number, w: number, h: number, col: string[]) {
  for (let j = 0; j < h; j++) { const s = w / 2 - j / h * w * 0.14; rect(c, x - s - 1, y - h + j, s * 2 + 2, 1, '#4a2018'); rect(c, x - s, y - h + j, s * 2, 1, col[1]); rect(c, x - s, y - h + j, 4, 1, col[0]); rect(c, x + s - 5, y - h + j, 5, 1, col[2]) }
  box(c, x - w / 2 - 4, y - h - 8, w + 8, 10, col[1], '#4a2018'); rect(c, x - w / 2 - 2, y - h - 7, w + 4, 2, col[0])
}

function mid(c: Ctx) {
  const wall = '#e8c9a2', wood = '#f3f0e6', lo = '#b9b3a8', edge = '#6a5648'
  // 先塗滿牆，再把窗戶的部分挖空
  rect(c, 0, 0, BACK, 214, wall)
  for (let x = 0; x < BACK; x += 16) { rect(c, x, 0, 8, 214, '#e2bf94'); rect(c, x + 8, 0, 1, 214, '#f1d8b8') }
  for (const [x, w] of PANES) {
    box(c, x - 9, TOP - 9, w + 18, H + 18, wood, edge); rect(c, x - 7, TOP - 7, w + 14, 1, '#ffffff'); rect(c, x - 7, TOP + H + 6, w + 14, 2, lo)
    c.clearRect(x, TOP, w, H)
    // 窗格
    for (const [a, b, d, e] of [[x + w / 2 - 3, TOP, 6, H], [x, TOP + 74, w, 6]]) { rect(c, a, b, d, e, wood); if (d < e) { rect(c, a, b, 1, e, '#ffffff'); rect(c, a + d - 1, b, 1, e, lo) } else { rect(c, a, b, d, 1, '#ffffff'); rect(c, a, b + e - 1, d, 1, lo) } }
    // 每格玻璃的角落結霜，底下積雪
    for (const gx of [x, x + w / 2 + 3]) for (const gy of [TOP, TOP + 80]) {
      const gw = w / 2 - 3, gh = gy === TOP ? 74 : H - 80
      for (let i = 0; i < gw; i++) for (let j = 0; j < gh; j++) {
        const d = Math.min(i, gw - 1 - i) + Math.min(j, gh - 1 - j)
        if (rnd(i * 3.1 + j * 17.7 + gx) * 15 > d + 2) rect(c, gx + i, gy + j, 1, 1, d < 5 ? '#ffffff' : '#dcebf6')
      }
      for (let i = 0; i < gw; i++) { const s = 2 + Math.round(Math.sin(i * 0.11 + gx) * 1.5 + Math.sin(i / gw * 3.14) * -1 + 1.4); rect(c, gx + i, gy + gh - s, 1, s, '#ffffff') }
    }
  }
  // 窗台上的盆栽
  sunflower(c, 104, 104, 21, 74); sunflower(c, 136, 130, 15, 50); pot(c, 118, 208, 46, 28, ['#f0a070', '#cf6b44', '#96452c'])
  sunflower(c, 566, 98, 23, 80); pot(c, 570, 208, 40, 28, ['#9fd0e0', '#5f9fb8', '#3a6f88'])
  for (const [dx, h] of [[-15, 26], [-8, 38], [0, 44], [8, 36], [15, 24]]) { line(c, 340 + dx * 0.4, 184, 340 + dx, 184 - h, 5, '#2f5a45'); line(c, 340 + dx * 0.4, 184, 340 + dx, 184 - h, 3, '#5ea37a'); rect(c, 339 + dx, 184 - h, 1, h * 0.7, '#a4d8a8') }
  pot(c, 340, 208, 38, 22, ['#fff0c4', '#e8c26a', '#b08a3a'])
  // 小澆水壺
  oval(c, 430, 192, 17, 14, '#3a4f4a'); oval(c, 430, 192, 16, 13, '#79b89c'); oval(c, 425, 188, 7, 5, '#b4e0c8'); line(c, 446, 192, 462, 176, 5, '#3a4f4a'); line(c, 446, 192, 462, 176, 3, '#79b89c'); box(c, 458, 170, 11, 7, '#79b89c', '#3a4f4a')
  for (let a = 1.8; a < 4.5; a += 0.03) rect(c, 413 + Math.cos(a) * 10, 190 + Math.sin(a) * 10, 2, 2, '#3a4f4a')
}

function front(c: Ctx) {
  // 漆成淡藍色的木頭窗台
  rect(c, 0, 202, FIELD, 68, '#9db9c9')
  const rows = [204, 217, 232, 249, 270]
  for (let r = 0; r < 4; r++) for (let x = -80 + r * 47, k = 0; x < FIELD; k++) {
    const y = rows[r], h = rows[r + 1] - y, w = 130 + Math.floor(rnd(k * 9 + r * 41) * 90), v = rnd(k * 5 + r * 13), base = v < 0.33 ? '#a9c4d2' : v < 0.66 ? '#9fbccb' : '#95b3c4'
    rect(c, x, y, w, h, base); rect(c, x, y, w, 1, '#cbdfe8'); rect(c, x, y + h - 1, w, 1, '#6d8ea2'); rect(c, x + w - 1, y, 1, h, '#6d8ea2')
    for (let g = 0; g < 6; g++) rect(c, x + rnd(g * 3 + k * 11 + r) * w * 0.6, y + 3 + Math.floor(rnd(g + k * 17 + r) * (h - 5)), 14 + rnd(g * 7 + k) * 34, 1, g % 2 ? '#86a6b8' : '#bcd3de')
    x += w
  }
  rect(c, 0, 201, FIELD, 1, '#4c687a'); rect(c, 0, 202, FIELD, 2, '#e4f0f5')
  // 從窗縫吹進來的雪，和幾顆瓜子、花瓣
  for (let k = 0; k < 9; k++) { const x = 30 + k * 84 + rnd(k) * 30, w = 14 + rnd(k * 3) * 16; oval(c, x, 205, w, 3, '#ffffff'); oval(c, x + 3, 206, w - 4, 2, '#e2eef6') }
  for (let k = 0; k < 40; k++) {
    const x = Math.floor(rnd(k * 13) * FIELD), y = 212 + Math.floor(rnd(k * 29) * 54)
    if (k % 3) { rect(c, x, y, 5, 2, '#f7b92a'); rect(c, x + 1, y, 3, 1, '#ffe27a'); rect(c, x, y + 2, 5, 1, '#7494a6') }
    else { rect(c, x, y, 5, 3, '#2b1710'); rect(c, x + 1, y + 1, 3, 1, '#f4ead9'); rect(c, x, y + 3, 5, 1, '#7494a6') }
  }
}

export const sill: StageArt = { back, live, mid, front }
