import { box, dither, line, oval, rect, text, type Ctx } from '../px'
import { BACK, FIELD, layer, rnd, type StageArt } from './base'

/** 瓜子山的稜線：背景裡兩大堆 */
const ridge = (x: number) => 214 - Math.max(0, 118 * Math.exp(-(((x - 470) / 105) ** 2)), 84 * Math.exp(-(((x - 210) / 82) ** 2)), 52 * Math.exp(-(((x - 640) / 60) ** 2)), 30 * Math.exp(-(((x - 60) / 70) ** 2)))

/** 一顆躺著的瓜子，dir 是傾斜方向，lit 是亮度 0 到 2 */
function seed(c: Ctx, x: number, y: number, dir: number, lit: number) {
  const shell = ['#565a86', '#6b6484', '#7a6258'][lit], pale = ['#8f97c4', '#c9c2cc', '#ffe9b8'][lit], edge = ['#343860', '#3a3454', '#40304a'][lit]
  for (let i = -7; i <= 7; i++) {
    // 一頭圓、一頭尖
    const h = 4 * Math.sqrt(1 - (i / 7.4) ** 2) * (1 - i * 0.035), yy = y + i * dir * 0.45
    rect(c, x + i, yy - h - 1, 1, h * 2 + 2, edge); rect(c, x + i, yy - h, 1, h * 2, shell)
    if (h > 2) for (const v of [-0.6, 0, 0.6]) rect(c, x + i, yy + v * h, 1, 1, pale)
  }
}

function back(c: Ctx) {
  // 木板牆，月光偏藍
  rect(c, 0, 0, BACK, 214, '#4a5684')
  for (let x = 0, k = 0; x < BACK; k++) {
    const w = 22 + Math.floor(rnd(k * 3) * 12), v = rnd(k * 7)
    rect(c, x, 0, w, 214, v < 0.4 ? '#46517e' : v < 0.75 ? '#4f5c8c' : '#566496'); rect(c, x, 0, 1, 214, '#6d7cae'); rect(c, x + w - 1, 0, 1, 214, '#2b3156')
    for (let g = 0; g < 9; g++) rect(c, x + 3 + rnd(g + k * 5) * (w - 8), rnd(g * 3 + k) * 200, 1, 12 + rnd(g * 7 + k) * 30, g % 2 ? '#3f4a76' : '#6270a4')
    if (v > 0.6) { oval(c, x + w / 2, 60 + v * 80, 3, 5, '#2f365e'); oval(c, x + w / 2, 60 + v * 80, 1, 3, '#5a6799') }
    x += w
  }
  // 高處的小窗與月亮
  box(c, 268, 16, 92, 74, '#2b3156', '#171a33'); dither(c, 272, 20, 84, 66, ['#16204a', '#24346c', '#3a4f90'])
  for (let k = 0; k < 24; k++) rect(c, 273 + rnd(k * 3) * 82, 21 + rnd(k * 7) * 62, 1, 1, '#dfe8ff')
  oval(c, 322, 48, 19, 19, '#c9d8ff'); oval(c, 320, 46, 16, 16, '#f6f8ff'); for (const [x, y, r] of [[314, 40, 3], [327, 50, 4], [318, 54, 2]]) oval(c, x, y, r, r, '#cfdcfa')
  for (const [x, y, w, h] of [[312, 20, 4, 66], [272, 51, 84, 4]]) { rect(c, x, y, w, h, '#2b3156'); rect(c, x, y, w > h ? w : 1, w > h ? 1 : h, '#6d7cae') }
  shelf(c, 20, 96, 170); shelf(c, 500, 82, 164)
  // 木箱
  for (const [x, y, s] of [[-14, 160, 54], [36, 172, 42], [574, 156, 58], [330, 176, 38]]) crate(c, x, y, s)
  // 瓜子山：由遠到近一顆顆疊上去
  for (let x = 0; x < BACK; x++) { const y = ridge(x); if (y < 212) rect(c, x, y, 1, 214 - y, '#4a4a74') }
  for (let row = 0; row < 18; row++) for (let x = -6 + (row % 2) * 8; x < BACK; x += 15) {
    const y = 96 + row * 7, px = x + rnd(x + row * 31) * 7
    if (y < ridge(px) + 1) continue
    // 頂端照到燈光，越往下越暗
    const lit = Math.abs(px - 470) < 90 - (y - 96) * 0.25 || Math.abs(px - 210) < 34 && y < 158 ? (rnd(px * 3 + y) > 0.3 ? 2 : 1) : rnd(px + y * 7) > 0.55 ? 1 : 0
    seed(c, px, y, rnd(px * 5 + y) > 0.5 ? 1 : -1, lit)
  }
}

function shelf(c: Ctx, x: number, y: number, w: number) {
  let at = x + 6
  for (let k = 0; at < x + w - 20; k++) {
    const jw = 18 + Math.floor(rnd(k * 5 + x) * 12), h = 24 + Math.floor(rnd(k * 7 + x) * 16)
    if (k % 3 === 2) { for (let j = 0; j < h; j++) { const s = Math.sin(j / h * 2.6 + 0.4) * 3; rect(c, at - s, y - h + j, jw + s * 2, 1, '#2f2f4e'); rect(c, at - s + 1, y - h + j, jw + s * 2 - 2, 1, '#8d86a4') } box(c, at - 1, y - h - 4, jw + 2, 6, '#a59dba', '#2f2f4e') }
    else {
      box(c, at, y - h, jw, h, '#7d90b8', '#222848'); const f = Math.round(h * (0.35 + rnd(k + x) * 0.4)); rect(c, at + 2, y - f, jw - 4, f - 2, '#4a3d52')
      for (let i = 0; i < 14; i++) rect(c, at + 3 + rnd(i * 3 + k) * (jw - 7), y - f + 1 + rnd(i * 7 + k) * (f - 5), 2, 1, '#b7a98f')
      rect(c, at + 3, y - h + 3, 2, h - 8, '#c4d4f0'); box(c, at + 1, y - h - 5, jw - 2, 7, '#8a7a86', '#222848')
    }
    at += jw + 7
  }
  box(c, x, y, w, 8, '#6d6484', '#222240'); rect(c, x + 2, y + 1, w - 4, 1, '#978cb0')
  for (const bx of [x + 12, x + w - 18]) { rect(c, bx, y + 8, 7, 9, '#222240'); rect(c, bx + 1, y + 8, 5, 7, '#574f6e') }
}
function crate(c: Ctx, x: number, y: number, s: number) {
  const h = 214 - y
  box(c, x, y, s, h, '#77688a', '#221d38'); for (let j = 0; j < 3; j++) { rect(c, x + 2, y + 3 + j * h / 3, s - 4, 1, '#a394b4'); rect(c, x + 2, y + (j + 1) * h / 3, s - 4, 1, '#443a5a') }
  line(c, x + 4, y + 4, x + s - 6, y + h - 6, 5, '#3a3150'); line(c, x + 4, y + 4, x + s - 6, y + h - 6, 3, '#8d7ea0')
  if (s > 45) text(c, '瓜子', x + s / 2, y + h / 2, 16, { fill: '#f2dca4', edge: '#221d38', align: 'center' })
}

let halo: HTMLCanvasElement | null = null
function live(c: Ctx, bx: number, t: number) {
  // 偶爾有一顆瓜子從山頂滾下來
  for (const [every, from, dir] of [[420, 470, -1], [560, 210, 1]]) {
    const k = t % every
    if (k < 110) { const x = from + dir * k * 1.35; seed(c, Math.round(x) - bx, Math.round(ridge(x) - 3 - Math.abs(Math.sin(k * 0.16)) * 5), (k >> 3) % 2 ? 1 : -1, 2) }
  }
  // 搖晃的吊燈
  const a = Math.sin(t * 0.022) * 0.16, x = Math.round(470 + Math.sin(a) * 72) - bx, y = Math.round(Math.cos(a) * 62)
  halo ??= layer(260, 200, g => { for (let r = 5; r > 0; r--) { g.globalAlpha = 0.07; oval(g, 130, 80, 24 * r, 20 * r, '#ffd070') } })
  c.drawImage(halo, x - 130, y - 72)
  line(c, 470 - bx, 0, x, y, 1, '#17162c')
  for (let j = 0; j < 9; j++) rect(c, x - 4 - j * 1.3, y + j, 9 + j * 2.6, 1, j < 1 || j > 7 ? '#221a30' : j < 4 ? '#c9574a' : '#93342f')
  oval(c, x, y + 11, 5, 4, '#ffb84a'); oval(c, x, y + 11, 3, 3, '#fff6cf')
}

/** 從窗戶斜斜照進來的月光，裡面有飄浮的灰塵 */
function glow(c: Ctx, bx: number, t: number) {
  c.globalAlpha = 0.13
  for (let y = 86; y < 236; y++) { const d = y - 86; rect(c, 272 - bx - d * 0.62, y, 84 + d * 0.34, 1, '#cfe0ff') }
  for (let k = 0; k < 26; k++) {
    const d = (rnd(k * 3) * 140 + 140 - t * (0.05 + rnd(k) * 0.08) % 140) % 140, x = 272 - d * 0.62 + (rnd(k * 7) + Math.sin(t * 0.01 + k) * 0.05) * (84 + d * 0.34)
    c.globalAlpha = 0.35 + 0.3 * Math.sin(t * 0.03 + k * 2)
    rect(c, x - bx, 88 + d, 1 + k % 2, 1 + k % 2, '#eef4ff')
  }
  c.globalAlpha = 1
}

function front(c: Ctx) {
  // 老舊的木地板
  rect(c, 0, 202, FIELD, 68, '#655a7a')
  const rows = [204, 216, 230, 247, 270]
  for (let r = 0; r < 4; r++) for (let x = -70 + r * 53, k = 0; x < FIELD; k++) {
    const y = rows[r], h = rows[r + 1] - y, w = 80 + Math.floor(rnd(k * 9 + r * 23) * 90), v = rnd(k * 5 + r * 19), base = v < 0.33 ? '#73678a' : v < 0.66 ? '#6a5f80' : '#605576'
    rect(c, x, y, w, h, base); rect(c, x, y, w, 1, '#9488aa'); rect(c, x, y + h - 1, w, 1, '#3b3352'); rect(c, x + w - 1, y, 1, h, '#3b3352')
    for (let g = 0; g < 7; g++) rect(c, x + rnd(g * 3 + k * 11 + r) * w * 0.6, y + 2 + Math.floor(rnd(g + k * 17 + r) * (h - 4)), 10 + rnd(g * 7 + k) * 34, 1, g % 2 ? '#544a6a' : '#817697')
    if (v > 0.6) for (const nx of [x + 4, x + w - 6]) rect(c, nx, y + h / 2, 2, 2, '#2f2844')
    x += w
  }
  rect(c, 0, 201, FIELD, 1, '#221d38'); rect(c, 0, 202, FIELD, 2, '#aa9cc0')
  // 滿地瓜子
  for (let k = 0; k < 90; k++) { const x = Math.floor(rnd(k * 13) * FIELD), y = 208 + Math.floor(rnd(k * 29) * 58); rect(c, x, y + 3, 6, 1, '#3b3352'); rect(c, x, y, 6, 3, '#231b30'); rect(c, x + 1, y + 1, 4, 1, k % 3 ? '#e8d8b4' : '#b7a9b8') }
}

export const storeroom: StageArt = { back, live, front, glow }
