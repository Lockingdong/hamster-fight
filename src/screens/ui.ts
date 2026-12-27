import type { Difficulty } from '../ai/cpu'
import { isMuted, setMuted, uiMove, uiOk } from '../audio/sfx'
import { CHAR_IDS, CHARS, type CharId } from '../fighters'
import { bake } from '../pixel/anim'
import { LOOPS } from '../pixel/clips'
import { oval, text } from '../render/px'
import { stampHamster } from '../render/scene'
import type { StageId } from '../render/stage'

export type Pick<T> = T | 'random'
export interface Choice { you: CharId; foe: Pick<CharId>; level: Difficulty; stage: Pick<StageId> }

const root = () => document.getElementById('ui')!
const COLORS: Record<CharId, string> = { mochi: '#e8794f', flash: '#6fa3d8', daifuku: '#a684cf', pepper: '#6fb59a' }

/** 換成新的介面；回傳容器方便綁事件 */
function mount(html: string): HTMLElement {
  root().innerHTML = html
  const el = root().firstElementChild as HTMLElement
  el.addEventListener('click', e => { if ((e.target as HTMLElement).closest('button')) uiOk() })
  return el
}
const on = (el: HTMLElement, sel: string, fn: (b: HTMLElement) => void) =>
  el.querySelectorAll<HTMLElement>(sel).forEach(b => b.addEventListener('click', () => fn(b)))
const focus = (el: HTMLElement, sel: string) => el.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true })

export function clearUi() { root().innerHTML = ''; previews = [] }
export const uiOpen = () => root().childElementCount > 0

// ---- 選單裡會動的倉鼠 ----

interface Preview { cv: HTMLCanvasElement; id: () => Pick<CharId>; flip: boolean; cheer: number }
let previews: Preview[] = []
let time = 0

export function drawPreviews() {
  time++
  previews.forEach((p, i) => {
    const r = p.cv.getBoundingClientRect(), short = innerHeight <= 480, card = i > 1
    const dpr = Math.min(short ? 3 : 2, devicePixelRatio || 1), id = p.id()
    // 一個像素放大成整數個螢幕像素，選單裡的倉鼠才不會大小格
    // 手機的格子矮，放大到幾乎填滿；卡片放不下時裁掉一點腳，臉才夠大
    const z = Math.max(1, Math.floor(Math.min(r.height * dpr / (!short ? 84 : card ? 64 : 78), r.width * dpr / 72)))
    const w = Math.round(r.width * dpr / z), h = Math.round(r.height * dpr / z)
    if (!w || !h) return
    if (p.cv.width !== w || p.cv.height !== h) { p.cv.width = w; p.cv.height = h }
    p.cv.style.imageRendering = 'pixelated'
    const c = p.cv.getContext('2d')!, x = Math.round(w / 2), y = short && card ? Math.max(h - 4, 75) : h - 5
    c.clearRect(0, 0, w, h)
    if (id === 'random') { text(c, '？', x, y - 32, 46, { fill: '#ffc52e', bright: '#fff2a0', align: 'center' }); return }
    if (p.cheer > 0) p.cheer--
    c.globalAlpha = 0.28; oval(c, x, y + 1, 24 * CHARS[id].size, 3, '#2b1710'); c.globalAlpha = 1
    const loop = p.cheer > 0 ? LOOPS.win : LOOPS.idle
    stampHamster(c, bake(id, loop.frames[Math.floor((time + i * 17) / loop.t) % loop.frames.length]), x, y, p.flip ? -1 : 1)
  })
}

/** 標題字：畫成像素再放大，底下墊一層紅色厚度 */
function logo(cv: HTMLCanvasElement) {
  cv.width = 196; cv.height = 66
  const c = cv.getContext('2d')!
  for (const [dy, fill, edge, bright] of [[5, '#8f2417', '#2b1710', null], [4, '#8f2417', '#8f2417', null], [2, '#d5402a', '#d5402a', null], [0, '#ffb01e', '#2b1710', '#fff2a0']] as const)
    [...'倉鼠快打'].forEach((ch, i) => text(c, ch, 28 + i * 46, 31 + dy + (i % 2 ? -3 : 1), 44, { fill, edge, bright, align: 'center' }))
}

// ---- 各個畫面 ----

export function showTitle(touch: boolean, go: () => void) {
  const el = mount(`<div class="title">
    <h1 aria-label="倉鼠快打"><canvas>倉鼠快打</canvas></h1>
    <div class="row"><button class="btn main" data-go>開始對戰</button><button class="btn" data-moves>操作與招式</button><a class="btn" href="./guide.html">角色介紹</a><button class="btn" data-mute></button></div>
    <p class="hint">${touch ? '左邊拖曳移動，右邊按鈕攻擊' : '<kbd>方向鍵</kbd>移動 <kbd>J</kbd>輕 <kbd>K</kbd>重 <kbd>L</kbd>必殺'}</p></div>`)
  previews = []
  logo(el.querySelector('h1 canvas')!)
  on(el, '[data-go]', go)
  on(el, '[data-moves]', () => showMoves(null, touch, () => showTitle(touch, go)))
  bindMute(el)
  focus(el, '[data-go]')
}

function bindMute(el: HTMLElement) {
  on(el, '[data-mute]', b => { setMuted(!isMuted()); b.textContent = isMuted() ? '音效：關' : '音效：開' })
  el.querySelectorAll('[data-mute]').forEach(b => { b.textContent = isMuted() ? '音效：關' : '音效：開' })
}

export function showSelect(ch: Choice, go: () => void, back: () => void) {
  let slot: 'you' | 'foe' = 'you'
  const seg = (key: string, items: [string, string][]) =>
    `<div class="seg" data-seg="${key}">${items.map(([v, n]) => `<button data-v="${v}">${n}</button>`).join('')}</div>`
  const el = mount(`<div class="select">
    <button class="slot you" data-slot="you"><span class="tag">你</span><canvas></canvas><b></b><small></small></button>
    <div class="cards">
      ${CHAR_IDS.map(id => `<button class="card" data-c="${id}" style="--c:${COLORS[id]}"><canvas></canvas><span>${CHARS[id].name}・${CHARS[id].type}</span></button>`).join('')}
      <button class="card any" data-c="random">隨機</button>
    </div>
    <button class="slot foe" data-slot="foe"><span class="tag">對手</span><canvas></canvas><b></b><small></small></button>
    <div class="opts"><button class="btn" data-back>返回</button>
      ${seg('level', [['easy', '簡單'], ['normal', '普通'], ['hard', '困難']])}
      ${seg('stage', [['random', '隨機場地'], ['kitchen', '廚房'], ['dojo', '道場']])}
      <button class="btn main" data-go>開打！</button></div></div>`)

  const mk = (sel: string, id: () => Pick<CharId>, flip: boolean): Preview =>
    ({ cv: el.querySelector<HTMLCanvasElement>(`${sel} canvas`)!, id, flip, cheer: 0 })
  const you = mk('.you', () => ch.you, false), foe = mk('.foe', () => ch.foe, true)
  previews = [you, foe, ...CHAR_IDS.map(id => mk(`[data-c=${id}]`, () => id, false))]

  const paint = () => {
    for (const k of ['you', 'foe'] as const) {
      const box = el.querySelector(`.${k}`)!, id = ch[k]
      box.classList.toggle('on', slot === k)
      box.querySelector('b')!.textContent = id === 'random' ? '隨機' : CHARS[id].name
      box.querySelector('small')!.textContent = id === 'random' ? '開打時才揭曉是誰' : CHARS[id].blurb
    }
    el.querySelectorAll<HTMLElement>('.card').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.c === ch[slot])))
    el.querySelectorAll<HTMLElement>('.seg button').forEach(b =>
      b.setAttribute('aria-pressed', String(ch[b.parentElement!.dataset.seg as 'level' | 'stage'] === b.dataset.v)))
  }
  on(el, '.slot', b => { slot = b.dataset.slot as 'you' | 'foe'; paint() })
  on(el, '.card', b => {
    const v = b.dataset.c as Pick<CharId>
    if (slot === 'you') {
      ch.you = v === 'random' ? CHAR_IDS[Math.floor(Math.random() * CHAR_IDS.length)] : v
      you.cheer = 45
      slot = 'foe'
    } else { ch.foe = v; foe.cheer = 45 }
    paint()
  })
  on(el, '.seg button', b => { (ch as unknown as Record<string, string>)[b.parentElement!.dataset.seg!] = b.dataset.v!; paint() })
  on(el, '[data-back]', back)
  on(el, '[data-go]', go)
  paint()
  focus(el, `[data-c=${ch.you}]`)
}

export function showPause(id: CharId, touch: boolean, resume: () => void, quit: () => void) {
  const el = mount(`<div class="veil"><div class="panel"><h2>暫停</h2>
    <div class="row"><button class="btn main" data-go>繼續</button><button class="btn" data-moves>操作與招式</button></div>
    <div class="row"><button class="btn" data-mute></button><button class="btn" data-quit>換角色</button></div></div></div>`)
  on(el, '[data-go]', resume)
  on(el, '[data-quit]', quit)
  on(el, '[data-moves]', () => showMoves(id, touch, () => showPause(id, touch, resume, quit)))
  bindMute(el)
  focus(el, '[data-go]')
}

export function showResult(winner: number, name: string, again: () => void, change: () => void, title: () => void) {
  const text = winner === 0 ? '你贏了！' : winner === 1 ? '你輸了…' : '平手！'
  const el = mount(`<div class="veil result"><div class="panel"><h2>${text}</h2>
    ${winner >= 0 ? `<p>${name}拿下這場比賽</p>` : ''}
    <div class="row"><button class="btn main" data-go>再戰一場</button><button class="btn" data-change>換角色</button><button class="btn" data-title>回標題</button></div></div></div>`)
  on(el, '[data-go]', again)
  on(el, '[data-change]', change)
  on(el, '[data-title]', title)
  focus(el, '[data-go]')
}

export function showMoves(id: CharId | null, touch: boolean, back: () => void) {
  const key = (id: string, name: string) => `<i class="key" data-k="${id}" role="img" aria-label="${name}鍵"></i>`
  const k = touch ? { l: key('light', '輕'), h: key('heavy', '重'), s: key('special', '必殺'), su: key('super', '超必殺') } : { l: 'J', h: 'K', s: 'L', su: 'J＋K' }
  const row = (a: string, b: string, c: string) => `<tr><th>${a}</th><td>${b}</td><td>${c}</td></tr>`
  const chars = (id ? [id] : CHAR_IDS).map(x => {
    const c = CHARS[x]
    return `<h3>${c.name}（${c.type}）</h3><table>
      ${row(c.moves.spA.name, k.s, c.moveInfo.spA)}${row(c.moves.spB.name, `↓＋${k.s}`, c.moveInfo.spB)}${row(c.moves.super.name, `氣滿時 ${k.su}`, c.moveInfo.super)}</table>`
  }).join('')
  const el = mount(`<div class="veil"><div class="panel moves"><div class="head"><h2>操作與招式</h2><button class="btn main" data-back>返回</button></div>
    <div class="scroll" tabindex="0"><table>
      ${row('移動', touch ? '搖桿' : '方向鍵或 WASD', '上跳躍、下蹲下，點兩下前進衝刺，按住就一直跑')}
      ${row('防禦', '按住後退', '對手滑鏟時要蹲著防，跳躍攻擊要站著防')}
      ${row('輕攻擊', k.l, '前撲抓擊，出招快，打中後可接重攻擊')}
      ${row('重攻擊', k.h, '全身衝撞，傷害高，蹲下使用是貼地滑鏟')}
      ${row('摔技', `靠近時 前進＋${k.h}`, '對手防禦時也抓得到')}
      ${row('連段', `${k.l} → ${k.h} → ${k.s}`, '打中時依序按，越後面傷害越低')}
      ${touch ? '' : row('傳統指令', '↓↘→＋J 或 K', '等於必殺鍵；↓↙← 等於 ↓＋L')}</table>${chars}</div></div></div>`)
  on(el, '[data-back]', back)
  focus(el, '[data-back]')
}

// ---- 鍵盤操作選單 ----

export function navKey(e: KeyboardEvent) {
  const cur = document.activeElement as HTMLElement | null
  if (e.code === 'KeyJ' && cur?.matches('button, a')) { e.preventDefault(); cur.click(); return }
  const v = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] } as Record<string, number[]>)[e.code]
  if (!v) return
  const scroll = root().querySelector('.scroll')
  if (scroll) { scroll.scrollTop += v[1] * 60; e.preventDefault(); return }
  e.preventDefault()
  const all = [...root().querySelectorAll<HTMLElement>('button, a')]
  const mid = (b: HTMLElement) => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }
  if (!cur || !all.includes(cur)) { all[0]?.focus(); return }
  const [x, y] = mid(cur)
  let best: HTMLElement | null = null, score = Infinity
  for (const b of all) {
    if (b === cur) continue
    const [bx, by] = mid(b), along = (bx - x) * v[0] + (by - y) * v[1], off = Math.abs((bx - x) * v[1]) + Math.abs((by - y) * v[0])
    if (along < 8) continue
    const sc = along + off * 2
    if (sc < score) { score = sc; best = b }
  }
  if (best) { best.focus(); uiMove() }
}
