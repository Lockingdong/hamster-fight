import type { Difficulty } from '../ai/cpu'
import { isMusicOn, setMusic } from '../audio/music'
import { isMuted, setMuted, uiMove, uiOk } from '../audio/sfx'
import { CHAR_IDS, CHARS, type CharId } from '../fighters'
import { bake } from '../pixel/anim'
import { LOOPS } from '../pixel/clips'
import { seedIcon } from '../render/props'
import { oval, text } from '../render/px'
import { stampHamster, tint } from '../render/scene'
import { STAGE_IDS, STAGE_NAMES, type StageId } from '../render/stage'
import type { Hero } from '../story/progress'
import { icon } from './icons'
import type { Talk } from './talk'

export type Pick<T> = T | 'random'
export interface Choice { you: CharId; foe: Pick<CharId>; level: Difficulty; stage: Pick<StageId> }

const root = () => document.getElementById('ui')!
const COLORS: Record<CharId, string> = { mochi: '#e8794f', flash: '#6fa3d8', daifuku: '#a684cf', pepper: '#6fb59a', sesame: '#8a94a8' }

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

export function clearUi() { root().innerHTML = ''; previews = []; drawTalk = () => {} }
export const uiOpen = () => root().childElementCount > 0

// ---- 選單裡會動的倉鼠 ----

/** card 是小格子；locked 只畫黑色剪影；medal 在角落放一顆破關的瓜子 */
interface Preview { cv: HTMLCanvasElement; id: () => Pick<CharId>; flip: boolean; cheer: number; card: boolean; locked?: boolean; medal?: boolean }
let previews: Preview[] = []
let time = 0

export function drawPreviews() {
  time++
  previews.forEach((p, i) => {
    const r = p.cv.getBoundingClientRect(), short = innerHeight <= 480, card = p.card
    const dpr = Math.min(short ? 3 : 2, devicePixelRatio || 1), id = p.id()
    // 一個像素放大成整數個螢幕像素，選單裡的倉鼠才不會大小格
    // 手機的格子矮，放大到幾乎填滿；卡片放不下時裁掉一點腳，臉才夠大
    const z = Math.max(1, Math.floor(Math.min(r.height * dpr / (!short ? 84 : card ? 64 : 78), r.width * dpr / (short ? 60 : 68))))
    const w = Math.round(r.width * dpr / z), h = Math.round(r.height * dpr / z)
    if (!w || !h) return
    if (p.cv.width !== w || p.cv.height !== h) { p.cv.width = w; p.cv.height = h }
    p.cv.style.imageRendering = 'pixelated'
    // 芝麻比較高，往下放一點，王冠才不會被切掉
    const c = p.cv.getContext('2d')!, x = Math.round(w / 2), y = Math.max(h - (short && card ? 4 : 5), id === 'sesame' ? 86 : short && card ? 75 : 0)
    c.clearRect(0, 0, w, h)
    if (id === 'random') { text(c, '？', x, h - 37, 46, { fill: '#ffc52e', bright: '#fff2a0', align: 'center' }); return }
    if (p.cheer > 0) p.cheer--
    c.globalAlpha = 0.28; oval(c, x, y + 1, 24 * CHARS[id].size, 3, '#2b1710'); c.globalAlpha = 1
    const loop = p.cheer > 0 ? LOOPS.win : LOOPS.idle
    const b = bake(id, loop.frames[p.locked ? 0 : Math.floor((time + i * 17) / loop.t) % loop.frames.length])
    stampHamster(c, p.locked ? tint(b, '#2b1710') : b, x, y, p.flip ? -1 : 1)
    if (p.locked) text(c, '？', x + 3, y - 26, 30, { fill: '#ffc52e', bright: '#fff2a0', align: 'center' })
    if (p.medal) { oval(c, w - 10, 10, 8, 8, '#2b1710'); oval(c, w - 10, 10, 7, 7, '#ffc52e'); seedIcon(c, w - 9.5, 10.5) }
  })
}

/** 標題字：畫成像素再放大，底下墊一層紅色厚度 */
function logo(cv: HTMLCanvasElement) {
  cv.width = 196; cv.height = 66
  const c = cv.getContext('2d')!
  for (const [dy, fill, edge, bright] of [[5, '#8f2417', '#2b1710', null], [4, '#8f2417', '#8f2417', null], [2, '#d5402a', '#d5402a', null], [0, '#ffb01e', '#2b1710', '#fff2a0']] as const)
    [...'鼠巴拉戲'].forEach((ch, i) => text(c, ch, 28 + i * 46, 31 + dy + (i % 2 ? -3 : 1), 44, { fill, edge, bright, align: 'center' }))
}

// ---- 各個畫面 ----

/** 右上角選單裡的社群連結，只放圖示 */
const LINKS = [
  ['youtube', 'YouTube', 'https://www.youtube.com/@tung_li_23'],
  ['threads', 'Threads', 'https://www.threads.com/@tung_li_23'],
] as const

export interface TitleActions { ids: CharId[]; story: () => void; resume: (() => void) | null; free: () => void }
/** resume 有值時代表有打到一半的闖關 */
export function showTitle(touch: boolean, act: TitleActions) {
  const el = mount(`<div class="title">
    <h1 aria-label="鼠巴拉戲"><canvas>鼠巴拉戲</canvas></h1>
    <div class="row">${act.resume ? '<button class="btn main" data-resume>繼續闖關</button>' : ''}<button class="btn ${act.resume ? '' : 'main'}" data-story>${act.resume ? '重新闖關' : '闖關模式'}</button><button class="btn" data-free>自由對戰</button></div>
    <div class="corner"><button class="btn" data-more aria-label="選單" aria-expanded="false" title="選單">${icon('menu')}</button>
      <div class="drop" hidden><button class="btn" data-moves>${icon('help')}操作與招式</button><button class="btn" data-music></button><button class="btn" data-mute></button><div class="links">${LINKS.map(([art, name, url]) => `<a class="btn" href="${url}" target="_blank" rel="noopener" aria-label="${name}" title="${name}">${icon(art)}</a>`).join('')}</div></div></div>
    <p class="hint">${touch ? '左邊拖曳移動，右邊按鈕攻擊' : '<kbd>方向鍵</kbd>或<kbd>WASD</kbd>移動 <kbd>J</kbd>輕 <kbd>K</kbd>重 <kbd>L</kbd>特殊'}</p></div>`)
  previews = []
  logo(el.querySelector('h1 canvas')!)
  on(el, '[data-story]', act.story)
  on(el, '[data-free]', act.free)
  if (act.resume) on(el, '[data-resume]', act.resume)
  on(el, '[data-moves]', () => showMoves(act.ids, touch, () => showTitle(touch, act), true))
  bindSound(el)
  const more = el.querySelector<HTMLElement>('[data-more]')!, drop = el.querySelector<HTMLElement>('.drop')!
  const open = (v: boolean) => { drop.hidden = !v; more.setAttribute('aria-expanded', String(v)) }
  // 點選單外面或按 Esc 就收起來
  el.addEventListener('click', e => {
    const t = e.target as HTMLElement
    if (t.closest('[data-more]')) open(!!drop.hidden)
    else if (!t.closest('.drop')) open(false)
  })
  el.addEventListener('keydown', e => { if (e.code === 'Escape' && !drop.hidden) { open(false); more.focus() } })
  focus(el, '.btn.main')
}

/** 音樂和音效的開關。標題的選單多一個小圖示，暫停畫面只有文字 */
function bindSound(el: HTMLElement) {
  const show = (sel: string, name: string, on: boolean, art: 'music' | 'sound') => {
    const b = el.querySelector(sel)!, label = `${name}：${on ? '開' : '關'}`
    b.innerHTML = (b.closest('.drop') ? icon(art, !on) : '') + label
  }
  const paint = () => { show('[data-music]', '音樂', isMusicOn(), 'music'); show('[data-mute]', '音效', !isMuted(), 'sound') }
  on(el, '[data-music]', () => { setMusic(!isMusicOn()); paint() })
  on(el, '[data-mute]', () => { setMuted(!isMuted()); paint() })
  paint()
}

const seg = (key: string, items: [string, string][]) =>
  `<div class="seg" data-seg="${key}">${items.map(([v, n]) => `<button data-v="${v}">${n}</button>`).join('')}</div>`
const LEVELS: [Difficulty, string][] = [['easy', '簡單'], ['normal', '普通'], ['hard', '困難']]
const cardOf = (id: CharId) => `<button class="card" data-c="${id}" style="--c:${COLORS[id]}"><canvas></canvas><span>${CHARS[id].name}・${CHARS[id].type}</span></button>`
const maker = (el: HTMLElement) => (sel: string, id: () => Pick<CharId>, more: Partial<Preview> = {}): Preview =>
  ({ cv: el.querySelector<HTMLCanvasElement>(`${sel} canvas`)!, id, flip: false, cheer: 0, card: true, ...more })
/** 把目前的選擇標示在卡片和分段按鈕上 */
function press(el: HTMLElement, card: string, segs: Record<string, string>) {
  el.querySelectorAll<HTMLElement>('.card').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.c === card)))
  el.querySelectorAll<HTMLElement>('.seg button').forEach(b => b.setAttribute('aria-pressed', String(segs[b.parentElement!.dataset.seg!] === b.dataset.v)))
}

/** 自由對戰的選角。ids 是能選的倉鼠，還沒解鎖芝麻時多一格黑色剪影 */
export function showSelect(ch: Choice, ids: CharId[], go: () => void, back: () => void) {
  let slot: 'you' | 'foe' = 'you'
  const open = ids.includes('sesame'), stages: Pick<StageId>[] = ['random', ...STAGE_IDS, ...(open ? ['storeroom' as const] : [])]
  const el = mount(`<div class="select">
    <button class="slot you" data-slot="you"><span class="tag">你</span><canvas></canvas><b></b><small></small></button>
    <div class="cards">
      ${ids.map(cardOf).join('')}
      ${open ? '' : '<button class="card locked" data-locked aria-label="還沒解鎖的倉鼠，闖關破關後解鎖"><canvas></canvas><span>破關後解鎖</span></button>'}
      <button class="card any" data-c="random"><canvas></canvas><span>隨機</span></button>
    </div>
    <button class="slot foe" data-slot="foe"><span class="tag">對手</span><canvas></canvas><b></b><small></small></button>
    <div class="opts"><button class="btn" data-back>返回</button>
      ${seg('level', LEVELS)}
      <button class="btn place" data-stage></button>
      <button class="btn main" data-go>開打！</button></div></div>`)

  const mk = maker(el), you = mk('.you', () => ch.you, { card: false }), foe = mk('.foe', () => ch.foe, { flip: true, card: false })
  previews = [you, foe, ...ids.map(id => mk(`[data-c=${id}]`, () => id)), mk('.any', () => 'random')]
  if (!open) previews.push(mk('.locked', () => 'sesame', { locked: true }))

  const paint = () => {
    for (const k of ['you', 'foe'] as const) {
      const box = el.querySelector(`.${k}`)!, id = ch[k]
      box.classList.toggle('on', slot === k)
      box.querySelector('b')!.textContent = id === 'random' ? '隨機' : CHARS[id].name
      box.querySelector('small')!.textContent = id === 'random' ? '開打時才揭曉是誰' : CHARS[id].blurb
    }
    press(el, ch[slot], { level: ch.level })
    el.querySelector('[data-stage]')!.textContent = `場地：${ch.stage === 'random' ? '隨機' : STAGE_NAMES[ch.stage]}`
  }
  on(el, '.slot', b => { slot = b.dataset.slot as 'you' | 'foe'; paint() })
  on(el, '[data-c]', b => {
    const v = b.dataset.c as Pick<CharId>
    if (slot === 'you') {
      ch.you = v === 'random' ? ids[Math.floor(Math.random() * ids.length)] : v
      you.cheer = 45
      slot = 'foe'
    } else { ch.foe = v; foe.cheer = 45 }
    paint()
  })
  on(el, '[data-locked]', () => {
    // 說明顯示在目前選的那一側
    el.querySelector(`.${slot} b`)!.textContent = '？？？'
    el.querySelector(`.${slot} small`)!.textContent = '用任何一隻倉鼠破關，就會加入！'
  })
  on(el, '.seg button', b => { ch.level = b.dataset.v as Difficulty; paint() })
  // 場地太多放不下一整排，按一下換一個
  on(el, '[data-stage]', () => { ch.stage = stages[(stages.indexOf(ch.stage) + 1) % stages.length]; paint() })
  on(el, '[data-back]', back)
  on(el, '[data-go]', go)
  paint()
  focus(el, `[data-c=${ch.you}]`)
}

/** 闖關選主角，對手和場地由劇情決定 */
export function showHero(ch: { hero: Hero; level: Difficulty }, cleared: Hero[], go: () => void, back: () => void) {
  const el = mount(`<div class="select hero">
    <div class="slot you on"><span class="tag">主角</span><canvas></canvas><b></b><small></small></div>
    <div class="cards">${CHAR_IDS.map(cardOf).join('')}</div>
    <div class="opts"><button class="btn" data-back>返回</button>${seg('level', LEVELS)}<button class="btn main" data-go>出發！</button></div></div>`)
  const mk = maker(el), you = mk('.you', () => ch.hero, { card: false })
  previews = [you, ...CHAR_IDS.map(id => mk(`[data-c=${id}]`, () => id, { medal: cleared.includes(id as Hero) }))]
  const paint = () => {
    el.querySelector('.you b')!.textContent = CHARS[ch.hero].name
    el.querySelector('.you small')!.textContent = `${CHARS[ch.hero].blurb}${cleared.includes(ch.hero) ? '（已破關）' : ''}`
    press(el, ch.hero, { level: ch.level })
  }
  on(el, '[data-c]', b => { ch.hero = b.dataset.c as Hero; you.cheer = 45; paint() })
  on(el, '.seg button', b => { ch.level = b.dataset.v as Difficulty; paint() })
  on(el, '[data-back]', back)
  on(el, '[data-go]', go)
  paint()
  focus(el, `[data-c=${ch.hero}]`)
}

/** 劇情對話的文字框。整個畫面都能點，鍵盤按 J、Enter、空白鍵 */
export function showTalk(talk: Talk, tag: string, done: () => void) {
  const el = mount(`<div class="talk"><div class="top"><span class="tag">${tag}</span><button class="btn" data-skip>跳過</button></div>
    <button class="say" data-next><b></b><p></p><i aria-hidden="true"></i></button></div>`)
  previews = []
  const box = el.querySelector('.say')!, name = box.querySelector('b')!, p = box.querySelector('p')!
  let last = ''
  drawTalk = () => {
    const who = talk.line[0], now = `${talk.index}|${talk.text}`
    if (now === last) return
    last = now
    name.textContent = who ? CHARS[who].name : ''
    name.hidden = !who
    name.style.setProperty('--c', who ? COLORS[who] : '')
    box.classList.toggle('narrate', !who)
    p.textContent = talk.text
    box.classList.toggle('wait', !talk.typing)
  }
  drawTalk()
  el.addEventListener('click', e => { if (!(e.target as HTMLElement).closest('[data-skip]') && !talk.next()) done() })
  on(el, '[data-skip]', done)
  focus(el, '[data-next]')
}
/** 每一格更新文字框 */
export let drawTalk = () => {}

/** 闖關打完一場：過關往下走，沒過可以一直重打 */
export function showStageResult(o: { title: string; note: string; main: string; go: () => void; ease: (() => void) | null; quit: () => void }) {
  const el = mount(`<div class="veil result"><div class="panel"><h2>${o.title}</h2><p>${o.note}</p>
    <div class="row"><button class="btn main" data-go>${o.main}</button>${o.ease ? '<button class="btn" data-ease>簡單一點再打</button>' : ''}<button class="btn" data-quit>回標題</button></div></div></div>`)
  on(el, '[data-go]', o.go)
  if (o.ease) on(el, '[data-ease]', o.ease)
  on(el, '[data-quit]', o.quit)
  focus(el, '[data-go]')
}

/** 破關畫面。第一次破關時芝麻加入 */
export function showFinale(hero: Hero, first: boolean, use: () => void, again: () => void, title: () => void) {
  const id: CharId = first ? 'sesame' : hero
  const el = mount(`<div class="veil finale"><div class="panel"><h2>${first ? '芝麻加入了！' : `${CHARS[hero].name}破關！`}</h2><canvas></canvas>
    <p>${first ? '自由對戰可以選芝麻和舊倉庫了' : '每隻倉鼠的故事都不一樣，換一隻看看'}</p>
    <div class="row">${first ? '<button class="btn main" data-use>用芝麻打一場</button>' : ''}<button class="btn ${first ? '' : 'main'}" data-again>換一隻闖關</button><button class="btn" data-title>回標題</button></div></div></div>`)
  previews = [maker(el)('.finale', () => id, { card: false, cheer: 1e9 })]
  if (first) on(el, '[data-use]', use)
  on(el, '[data-again]', again)
  on(el, '[data-title]', title)
  focus(el, '.btn.main')
}

export function showPause(id: CharId, touch: boolean, leave: string, resume: () => void, quit: () => void) {
  const el = mount(`<div class="veil"><div class="panel"><h2>暫停</h2>
    <div class="row"><button class="btn main" data-go>繼續</button><button class="btn" data-moves>操作與招式</button></div>
    <div class="row"><button class="btn" data-music></button><button class="btn" data-mute></button><button class="btn" data-quit>${leave}</button></div></div></div>`)
  on(el, '[data-go]', resume)
  on(el, '[data-quit]', quit)
  on(el, '[data-moves]', () => showMoves([id], touch, () => showPause(id, touch, leave, resume, quit)))
  bindSound(el)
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

/** guide 是要不要放介紹頁的連結；對戰中不放，免得誤按離開 */
export function showMoves(ids: CharId[], touch: boolean, back: () => void, guide = false) {
  const key = (id: string, name: string) => `<i class="key" data-k="${id}" role="img" aria-label="${name}鍵"></i>`
  const k = touch ? { l: key('light', '輕'), h: key('heavy', '重'), s: key('special', '特殊'), su: key('super', '必殺') } : { l: 'J', h: 'K', s: 'L', su: 'J＋K' }
  const row = (a: string, b: string, c: string) => `<tr><th>${a}</th><td>${b}</td><td>${c}</td></tr>`
  const chars = ids.map(x => {
    const c = CHARS[x]
    return `<h3>${c.name}（${c.type}）</h3><table>
      ${row(c.moves.spA.name, k.s, c.moveInfo.spA)}${row(c.moves.spB.name, `↓＋${k.s}`, c.moveInfo.spB)}${row(c.moves.super.name, `氣滿時 ${k.su}`, c.moveInfo.super)}</table>`
  }).join('')
  const el = mount(`<div class="veil"><div class="panel moves"><div class="head"><h2>操作與招式</h2><div class="row">${guide ? '<a class="btn" href="./guide.html">完整介紹</a>' : ''}<button class="btn main" data-back>返回</button></div></div>
    <div class="scroll" tabindex="0"><table>
      ${row('移動', touch ? '搖桿' : '方向鍵或 WASD', '上跳躍、下蹲下，點兩下前進衝刺，按住就一直跑')}
      ${row('防禦', '按住後退', '對手滑鏟時要蹲著防，跳躍攻擊要站著防')}
      ${row('輕攻擊', k.l, '前撲抓擊，出招快，打中後可再接輕攻擊，最多三下')}
      ${row('重攻擊', k.h, '全身衝撞，傷害高，蹲下使用是貼地滑鏟，會把對手鏟飛')}
      ${row('摔技', `靠近時 前進＋${k.h}`, '對手防禦時也抓得到')}
      ${row('連段', `${k.l} → ${k.l} → ${k.l} → ${k.h} → ${k.s}`, '打中時依序按，越後面傷害越低')}
      ${touch ? '' : row('傳統指令', '↓↘→＋J 或 K', '等於 L；↓↙← 等於 ↓＋L')}</table>${chars}</div></div></div>`)
  on(el, '[data-back]', back)
  focus(el, '[data-back]')
}

// ---- 鍵盤操作選單 ----

export function navKey(e: KeyboardEvent) {
  const cur = document.activeElement as HTMLElement | null
  // 按住不放不能連續觸發，不然劇情會一口氣跳完
  if (e.repeat && ['KeyJ', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); return }
  if (e.code === 'KeyJ' && cur?.matches('button, a')) { e.preventDefault(); cur.click(); return }
  const v = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] } as Record<string, number[]>)[e.code]
  if (!v) return
  const scroll = root().querySelector('.scroll')
  // 上下捲動內容，左右還是可以換按鈕
  if (scroll && v[1]) { scroll.scrollTop += v[1] * 60; e.preventDefault(); return }
  e.preventDefault()
  const all = [...root().querySelectorAll<HTMLElement>('button, a')].filter(b => b.getClientRects().length)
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
