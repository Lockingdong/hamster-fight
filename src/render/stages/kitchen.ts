import { box, dither, line, oval, rect, text, type Ctx } from '../px'
import { BACK, FIELD, rnd, VIEW_H, type StageArt } from './base'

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

export const kitchen: StageArt = { back: kitchenBack, front: counter }
