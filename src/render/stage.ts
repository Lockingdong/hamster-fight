import { STAGE_W } from '../sim/state'
import { box, dither, line, oval, rect, ring, text, type Ctx } from './px'

export type StageId = 'kitchen' | 'dojo'
/** 低解析畫面：1 像素等於 2 個對戰單位 */
export const PX = 2
export const VIEW_H = 270
export const FLOOR = 226
export const MIN_W = 480, MAX_W = 600
const FIELD = STAGE_W / PX, BACK = 680
/** 背景層捲動較慢，產生景深 */
const PARALLAX = (BACK - MAX_W) / (FIELD - MAX_W)

interface Layers { back: HTMLCanvasElement; front: HTMLCanvasElement }
const cache = new Map<StageId, Layers>()
const spin: HTMLCanvasElement[] = []

function layer(w: number, h: number, paint: (c: Ctx) => void) {
  const cv = document.createElement('canvas')
  cv.width = w; cv.height = h
  paint(cv.getContext('2d')!)
  return cv
}
/** 固定的假亂數，讓每次畫出來的場景一樣 */
const rnd = (n: number) => { const v = Math.sin(n * 91.7) * 47453.3; return v - Math.floor(v) }

/** camX 是畫面左緣在場地中的像素位置 */
export function drawStage(c: Ctx, id: StageId, camX: number, viewW: number, t: number) {
  let l = cache.get(id)
  if (!l) cache.set(id, l = { back: layer(BACK, VIEW_H, id === 'kitchen' ? kitchenBack : dojoBack), front: layer(FIELD, VIEW_H, id === 'kitchen' ? counter : shavings) })
  const bx = Math.round(Math.min(camX * PARALLAX, BACK - viewW))
  c.drawImage(l.back, -bx, 0)
  if (id === 'dojo') wheel(c, BACK / 2 - bx, 116, t)
  c.drawImage(l.front, -camX, 0)
}

// ---- 廚房 ----

function kitchenBack(c: Ctx) {
  // 磁磚：每塊有亮邊與暗邊
  rect(c, 0, 0, BACK, VIEW_H, '#86aea6')
  for (let y = 0; y < 8; y++) for (let x = -1; x < 18; x++) {
    const px = x * 40 + (y % 2) * 20, py = y * 28, v = rnd(x * 7 + y * 13), base = v > 0.86 ? '#b4d3c6' : v < 0.14 ? '#9cc3b8' : '#a7cbc0'
    rect(c, px + 1, py + 1, 38, 26, base)
    rect(c, px + 1, py + 1, 38, 1, '#c6e0d5'); rect(c, px + 1, py + 1, 1, 26, '#bcd9cd'); rect(c, px + 1, py + 26, 38, 1, '#8fb8ad')
    if (v > 0.7) { rect(c, px + 5, py + 5, 6, 1, '#d8ece3'); rect(c, px + 5, py + 6, 2, 1, '#d8ece3') }
  }
  // 窗戶與夕陽
  box(c, 252, 18, 164, 122, '#c79a66', '#4f2f1c'); rect(c, 255, 21, 158, 2, '#e6c08b'); rect(c, 255, 135, 158, 3, '#8f6238')
  dither(c, 260, 27, 148, 104, ['#e8794f', '#f4a261', '#fbc77c', '#ffe3a6'])
  oval(c, 370, 66, 15, 15, '#ffe9a0'); oval(c, 368, 64, 11, 11, '#fff8dc')
  for (const [x, y, w] of [[276, 48, 34], [284, 45, 18], [330, 84, 30], [338, 81, 16], [384, 92, 20]]) { rect(c, x, y, w, 3, '#ffd9a0'); rect(c, x + 3, y + 3, w - 8, 1, '#f0a066') }
  for (let x = 0; x < 148; x++) {
    const a = 108 + Math.round(Math.sin(x * 0.045) * 7 + Math.sin(x * 0.12) * 2), b = 118 + Math.round(Math.sin(x * 0.06 + 2) * 5)
    rect(c, 260 + x, a, 1, 131 - a, '#a85c4e'); rect(c, 260 + x, a, 1, 1, '#d98863'); rect(c, 260 + x, b, 1, 131 - b, '#6d3f42')
  }
  rect(c, 330, 27, 6, 104, '#c79a66'); rect(c, 330, 27, 1, 104, '#e6c08b'); rect(c, 335, 27, 1, 104, '#8f6238')
  rect(c, 260, 74, 148, 5, '#c79a66'); rect(c, 260, 74, 148, 1, '#e6c08b'); rect(c, 260, 78, 148, 1, '#8f6238')
  // 格紋窗簾
  for (const s of [-1, 1]) for (let y = 0; y < 82; y++) {
    const w = Math.round(44 - 26 * (y / 82) ** 0.7 + Math.sin(y * 0.2)), e = s < 0 ? 244 : 424
    for (let i = 0; i < w; i++) {
      const fold = Math.sin(i * 0.75 + y * 0.03), chk = ((i >> 2) + (y >> 2)) % 2
      rect(c, s < 0 ? e + i : e - i, 16 + y, 1, 1, i === w - 1 || y === 81 ? '#6d1d1a' : fold > 0.45 ? (chk ? '#f1836a' : '#fff1dc') : fold < -0.5 ? (chk ? '#a8302a' : '#dba98f') : chk ? '#d5493a' : '#f4d3bb')
    }
  }
  box(c, 234, 10, 200, 7, '#a26b41', '#4f2f1c'); rect(c, 236, 11, 196, 1, '#d09a68'); oval(c, 233, 13, 4, 4, '#4f2f1c'); oval(c, 233, 13, 3, 3, '#c98f58'); oval(c, 435, 13, 4, 4, '#4f2f1c'); oval(c, 435, 13, 3, 3, '#c98f58')
  shelf(c, 34, ['#f0a830', '#c9402f', '#6b9b4d']); shelf(c, 476, ['#7d4fa8', '#f0a830', '#b56f36'])
  // 掛在牆上的鍋鏟
  for (const [x, col] of [[58, 0], [88, 1], [552, 0], [586, 1]]) {
    const [a, b, d] = col ? ['#d6a46c', '#b07a45', '#6b4322'] : ['#dfe6ec', '#a9b5c0', '#5c6873']
    rect(c, x - 1, 128, 3, 2, '#4f2f1c'); rect(c, x - 2, 130, 5, 42, d); rect(c, x - 1, 131, 3, 40, b); rect(c, x - 1, 131, 1, 40, a)
    if (col) { oval(c, x, 180, 9, 12, d); oval(c, x, 180, 8, 11, b); oval(c, x - 2, 178, 4, 7, a) }
    else { box(c, x - 9, 170, 19, 23, b, d); rect(c, x - 7, 172, 2, 19, a); for (const k of [-4, 0, 4]) rect(c, x + k, 175, 2, 13, d) }
  }
  sack(c, 470, 224); sack(c, 128, 224, true)
  tomato(c, 170, 208, 18); tomato(c, 204, 212, 14)
  box(c, 526, 176, 56, 50, '#c98f4e', '#4f2f1c')
  for (let y = 0; y < 3; y++) { rect(c, 528, 179 + y * 16, 52, 10, '#dba765'); rect(c, 528, 179 + y * 16, 52, 1, '#f0c78c'); rect(c, 528, 188 + y * 16, 52, 1, '#a06a35') }
  for (const x of [534, 548, 562, 574]) oval(c, x, 173, 7, 6, '#4f2f1c')
  for (const x of [534, 548, 562, 574]) { oval(c, x, 173, 6, 5, '#d9a04e'); rect(c, x - 3, 170, 3, 1, '#f7d793') }
}

function shelf(c: Ctx, x: number, jars: string[]) {
  jars.forEach((col, i) => {
    const jx = x + 12 + i * 52, h = 38 + (i % 2) * 12, t = 103 - h
    box(c, jx, t, 40, h, '#cfe6e4', '#3f5a58'); rect(c, jx + 2, t + 2, 36, h - 4, '#b5d6d3')
    const f = Math.round(h * 0.7)
    rect(c, jx + 2, 101 - f, 36, f, col)
    for (let k = 0; k < 46; k++) {
      const a = rnd(k * 3 + i * 50 + x), b = rnd(k * 5 + i * 31 + x)
      rect(c, jx + 3 + Math.floor(a * 33), 102 - f + Math.floor(b * (f - 3)), 2, 2, k % 3 ? 'rgba(255,255,255,.28)' : 'rgba(40,10,10,.28)')
    }
    rect(c, jx + 5, t + 4, 2, h - 9, '#ffffff'); rect(c, jx + 8, t + 4, 1, h - 14, '#e6f4f2')
    box(c, jx + 2, t - 7, 36, 9, '#b9804c', '#4f2f1c'); rect(c, jx + 4, t - 6, 32, 1, '#e0ae78')
  })
  box(c, x, 103, 168, 9, '#a26b41', '#4f2f1c'); rect(c, x + 2, 104, 164, 1, '#d09a68'); rect(c, x + 2, 110, 164, 1, '#7a4a28')
  for (const bx of [x + 14, x + 146]) { rect(c, bx, 112, 8, 8, '#4f2f1c'); rect(c, bx + 1, 112, 6, 6, '#8f5c34') }
}
function sack(c: Ctx, x: number, y: number, small = false) {
  const w = small ? 36 : 50, h = small ? 44 : 64
  for (let j = 0; j < h; j++) { const q = Math.round(Math.sin(j / h * 2.6 + 0.35) * 5); rect(c, x - q, y - h + j, w + q * 2, 1, '#6b4f36'); rect(c, x - q + 1, y - h + j, w + q * 2 - 2, 1, j % 9 === 8 ? '#e3d3b4' : '#f3e7cd'); rect(c, x + w + q - 8, y - h + j, 7, 1, '#d8c5a2') }
  box(c, x - 1, y - h - 6, w + 2, 8, '#e3d3b4', '#6b4f36'); rect(c, x + 4, y - h + 3, w - 8, 2, '#c4402f')
  if (!small) { text(c, '麵粉', x + w / 2, y - h / 2 + 4, 17, { fill: '#c4402f', edge: null, align: 'center' }) }
  else { oval(c, x + w / 2, y - 20, 9, 9, '#d9a04e'); oval(c, x + w / 2, y - 20, 6, 6, '#f3e7cd'); rect(c, x + w / 2, y - 28, 1, 17, '#d9a04e') }
}
function tomato(c: Ctx, x: number, y: number, r: number) {
  oval(c, x, y, r + 1, r, '#5e1714'); oval(c, x, y, r, r - 1, '#b52e22'); oval(c, x - 1, y - 2, r - 2, r - 4, '#d94a35'); oval(c, x - r * 0.3, y - r * 0.4, r * 0.4, r * 0.3, '#f07a5c'); rect(c, x - r * 0.45, y - r * 0.55, 3, 2, '#ffd2bd')
  for (const [dx, dy] of [[-7, 2], [-3, 4], [3, 4], [7, 2], [0, -5]]) line(c, x, y - r + 1, x + dx, y - r + 1 + dy, 2, '#3c6e33')
}

function counter(c: Ctx) {
  // 木頭流理台：一片片木板，順著木紋有深淺
  rect(c, 0, 202, FIELD, 68, '#b97f49')
  const rows = [204, 215, 228, 244, 270]
  for (let r = 0; r < 4; r++) {
    const y = rows[r], h = rows[r + 1] - y
    for (let x = -60 + r * 37, k = 0; x < FIELD; k++) {
      const w = 90 + Math.floor(rnd(k * 9 + r * 77) * 80), v = rnd(k * 5 + r * 31), base = v < 0.33 ? '#c98d54' : v < 0.66 ? '#c08349' : '#b77a42'
      rect(c, x, y, w, h, base); rect(c, x, y, w, 1, '#dfab73'); rect(c, x, y + h - 1, w, 1, '#8a5529'); rect(c, x + w - 1, y, 1, h, '#8a5529')
      for (let g = 0; g < 7; g++) {
        const gy = y + 2 + Math.floor(rnd(g + k * 17 + r * 5) * (h - 4)), gx = x + Math.floor(rnd(g * 3 + k * 11 + r) * w * 0.6), len = 12 + Math.floor(rnd(g * 7 + k) * 40)
        rect(c, gx, gy, Math.min(len, x + w - gx - 2), 1, g % 2 ? '#a86d38' : '#d59c62')
      }
      if (v > 0.8) { oval(c, x + w / 2, y + h / 2, 4, 2, '#8a5529'); oval(c, x + w / 2, y + h / 2, 2, 1, '#6b3f1e') }
      x += w
    }
  }
  rect(c, 0, 201, FIELD, 1, '#6b3f1e'); rect(c, 0, 202, FIELD, 2, '#efc189')
  // 散落的瓜子
  for (let k = 0; k < 30; k++) { const x = Math.floor(rnd(k * 13) * FIELD), y = 246 + Math.floor(rnd(k * 29) * 20); rect(c, x, y, 5, 3, '#2b1710'); rect(c, x + 1, y + 1, 3, 1, '#f4ead9'); rect(c, x, y + 3, 5, 1, '#8a5529') }
}

// ---- 滾輪道場 ----

function dojoBack(c: Ctx) {
  dither(c, 0, 0, BACK, 214, ['#1f1838', '#33264f', '#5a3a68', '#97546f', '#d97a5c', '#f2a765'])
  for (let k = 0; k < 70; k++) { const x = Math.floor(rnd(k * 3) * BACK), y = Math.floor(rnd(k * 7) * 90); rect(c, x, y, 1, 1, k % 4 ? '#b8a4d0' : '#fff3d9') }
  oval(c, 150, 60, 24, 24, '#f7dca4'); oval(c, 147, 57, 20, 20, '#fff0c9'); for (const [x, y, r] of [[142, 52, 4], [156, 66, 5], [150, 48, 2], [139, 65, 3]]) oval(c, x, y, r, r, '#ecd096')
  // 遠方屋頂
  for (const [x, w, y] of [[20, 130, 176], [440, 150, 170], [300, 90, 188], [590, 90, 182]]) {
    for (let j = 0; j < 14; j++) rect(c, x - 8 + j * 1.2, y + 13 - j, w + 16 - j * 2.4, 1, j === 13 ? '#6b4470' : '#3a2848')
    rect(c, x + 6, y + 14, w - 12, 60, '#2f213d')
    for (let i = 0; i < 4; i++) rect(c, x + 16 + i * (w - 28) / 4, y + 22, 9, 10, i % 2 ? '#f2b75a' : '#7a4a5c')
  }
  // 籠子鐵欄
  for (const y of [34, 158]) { rect(c, 0, y, BACK, 7, '#1c1530'); rect(c, 0, y + 1, BACK, 5, '#5c4f7c'); rect(c, 0, y + 1, BACK, 1, '#9a8cc0') }
  for (let x = 6; x < BACK; x += 29) { rect(c, x, 0, 6, 214, '#1c1530'); rect(c, x + 1, 0, 4, 214, '#5c4f7c'); rect(c, x + 1, 0, 1, 214, '#9a8cc0'); rect(c, x + 4, 0, 1, 214, '#3f3559') }
  // 燈籠
  ;['倉', '鼠', '道', '場'].forEach((ch, i) => {
    const x = [84, 194, 486, 596][i], y = 84
    c.globalAlpha = 0.16; oval(c, x, y, 50, 50, '#ffb45a'); oval(c, x, y, 38, 38, '#ffb45a'); c.globalAlpha = 1
    rect(c, x - 1, 0, 2, 58, '#140e22')
    oval(c, x, y, 23, 26, '#4a1115'); oval(c, x, y, 22, 25, '#c23a2a'); oval(c, x - 2, y - 1, 17, 22, '#e2563a'); oval(c, x - 5, y - 3, 9, 15, '#f5845a')
    for (let k = -20; k <= 20; k += 6) for (let q = -20; q <= 20; q++) if (Math.hypot(q / 22, k / 25) < 1) rect(c, x + q, y + k + Math.round((q / 11) ** 2 * 0.5), 1, 1, '#a42c22')
    for (const v of [58, 106]) { box(c, x - 11, v, 23, 7, '#4a2e3a', '#1a1018'); rect(c, x - 9, v + 1, 19, 1, '#8a5a5c') }
    for (const q of [-4, 0, 4]) rect(c, x + q, 113, 1, 9, '#f2b75a')
    text(c, ch, x, y, 22, { fill: '#fff1cf', edge: '#6a1a18', align: 'center' })
  })
  // 飲水瓶
  box(c, 636, 44, 30, 76, '#8cc4e4', '#24405a'); rect(c, 638, 70, 26, 48, '#5a9fd0'); rect(c, 638, 70, 26, 2, '#c9ecff'); rect(c, 640, 48, 3, 64, '#e4f6ff'); rect(c, 645, 48, 1, 58, '#b9e2f6')
  box(c, 641, 118, 20, 11, '#d64535', '#5a1712'); rect(c, 643, 119, 16, 2, '#f07a5c'); line(c, 650, 129, 640, 152, 4, '#4d5866'); line(c, 650, 129, 640, 152, 2, '#c4ced8')
}

const WHEEL_FRAMES = 10
/** 木頭滾輪：先畫好一格輻條間距內的轉動，再循環播放 */
function wheel(c: Ctx, x: number, y: number, t: number) {
  if (!spin.length) for (let f = 0; f < WHEEL_FRAMES; f++) spin.push(layer(190, 190, g => {
    ring(g, 95, 95, 92, 13, '#22162e'); ring(g, 95, 95, 90, 9, '#c98a2f'); ring(g, 95, 95, 90, 3, '#f0b94e'); ring(g, 95, 95, 84, 2, '#9a6420')
    for (let i = 0; i < 12; i++) {
      const a = (i + f / WHEEL_FRAMES) * Math.PI / 6, co = Math.cos(a), si = Math.sin(a)
      line(g, 95 + co * 12, 95 + si * 12, 95 + co * 80, 95 + si * 80, 5, '#22162e'); line(g, 95 + co * 12, 95 + si * 12, 95 + co * 80, 95 + si * 80, 3, '#a87026'); line(g, 95 + co * 12, 94 + si * 12, 95 + co * 80, 94 + si * 80, 1, '#dba548')
      const b = a + Math.PI / 12; line(g, 95 + Math.cos(b) * 82, 95 + Math.sin(b) * 82, 95 + Math.cos(b) * 88, 95 + Math.sin(b) * 88, 2, '#7a4c18')
    }
    oval(g, 95, 95, 14, 14, '#22162e'); oval(g, 95, 95, 12, 12, '#c4402f'); oval(g, 93, 93, 7, 7, '#ec7a58'); rect(g, 90, 89, 3, 2, '#ffd9c2')
  }))
  const X = Math.round(x), Y = Math.round(y)
  for (const s of [-1, 1]) { line(c, X, Y, X + s * 46, Y + 104, 10, '#22162e'); line(c, X, Y, X + s * 46, Y + 104, 6, '#6d4a5c'); line(c, X - 2, Y, X + s * 46 - 2, Y + 104, 2, '#a07a88') }
  c.drawImage(spin[Math.floor(t / 7) % WHEEL_FRAMES], X - 95, Y - 95)
}

function shavings(c: Ctx) {
  // 鋪滿木屑的地面
  const top = (x: number) => 206 + Math.round(Math.sin(x * 0.09) * 2 + Math.sin(x * 0.031 + 1) * 2 + rnd(x >> 2) * 2)
  for (let x = 0; x < FIELD; x++) { const y = top(x); rect(c, x, y, 1, 270 - y, '#d09a58'); rect(c, x, y, 1, 1, '#6b3f1e'); rect(c, x, y + 1, 1, 2, '#f4d398') }
  for (let k = 0; k < 1500; k++) {
    const x = Math.floor(rnd(k * 1.7) * FIELD), y = 211 + Math.floor(rnd(k * 2.9) * 58), d = (y - 211) / 58, w = 3 + Math.floor(rnd(k * 5) * (3 + d * 5)), kind = k % 4
    const col = ['#f4d398', '#e6b974', '#b97a40', '#a2682f'][kind]
    // 每片木屑是捲起來的弧形
    rect(c, x, y, w, 1, col); rect(c, x - 1, y + 1, 1, 1 + (k % 2), col); rect(c, x + w, y + 1, 1, 1, col)
    if (kind < 2) rect(c, x, y + 1, w, 1, '#b07338')
  }
}
