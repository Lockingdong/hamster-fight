import { box, dither, line, oval, rect, ring, text, type Ctx } from '../px'
import { BACK, FIELD, layer, rnd, type StageArt } from './base'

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

const spin: HTMLCanvasElement[] = []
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

export const dojo: StageArt = { back: dojoBack, live: (c, bx, t) => wheel(c, BACK / 2 - bx, 116, t), front: shavings }
