import './style.css'
import { unlockAudio } from './audio/sfx'
import { CHAR_IDS, CHARS } from './fighters'
import { Keyboard } from './input/keyboard'
import { Touch } from './input/touch'
import { MAX_W, MIN_W, VIEW_H, type StageId } from './render/stage'
import { Fight } from './screens/fight'
import { clearUi, drawPreviews, navKey, showPause, showResult, showSelect, showTitle, uiOpen, type Choice } from './screens/ui'
import { MAX_METER } from './sim/state'

const canvas = document.getElementById('game') as HTMLCanvasElement
const screen = canvas.getContext('2d', { alpha: false })!
/** 真正作畫的低解析畫面，再整數倍放大到螢幕上 */
const low = document.createElement('canvas')
const c = low.getContext('2d', { alpha: false })!
/** 血條和字幕自己一層，不受鏡頭遠近影響 */
const hud = document.createElement('canvas')
const over = hud.getContext('2d')!
const debug = new URLSearchParams(location.search).has('debug')
const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)]
const seed = () => Math.floor(Math.random() * 2 ** 31)
const STAGES: StageId[] = ['kitchen', 'dojo']

let touchMode = matchMedia('(pointer: coarse)').matches
let view = { W: MIN_W, insetL: 0, insetR: 0 }
let mode: 'title' | 'select' | 'fight' | 'result' = 'title'
let paused = false
let resultWait = 0
const choice: Choice = { you: 'mochi', foe: 'random', level: 'easy', stage: 'random' }
let fight = demo()

const keyboard = new Keyboard()
const touch = new Touch(document.getElementById('touch')!, () => pause())

function demo() {
  const p1 = pick(CHAR_IDS)
  return new Fight({ p1, p2: pick(CHAR_IDS.filter(x => x !== p1)), stage: pick(STAGES), level: 'normal', seed: seed(), demo: true })
}

function title() {
  mode = 'title'
  paused = false
  fight = demo()
  showTitle(touchMode, select)
}
function select() {
  mode = 'select'
  paused = false
  showSelect(choice, start, title)
}
function start() {
  const others = CHAR_IDS.filter(x => x !== choice.you)
  fight = new Fight({
    p1: choice.you, p2: choice.foe === 'random' ? pick(others) : choice.foe,
    stage: choice.stage === 'random' ? pick(STAGES) : choice.stage, level: choice.level, seed: seed(), debug,
  })
  mode = 'fight'
  paused = false
  resultWait = 0
  keyboard.reset()
  touch.reset()
  clearUi()
}
function pause() {
  if (mode !== 'fight' || paused || fight.over) return
  paused = true
  showPause(choice.you, touchMode, resume, select)
}
function resume() {
  paused = false
  keyboard.reset()
  touch.reset()
  clearUi()
}

function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio || 1)
  const W = Math.round(Math.max(MIN_W, Math.min(MAX_W, VIEW_H * (w / h))) / 2) * 2
  const k = Math.min(w / W, h / VIEW_H), cw = W * k, chh = VIEW_H * k, left = (w - cw) / 2
  canvas.style.cssText = `left:${left}px;top:${(h - chh) / 2}px;width:${cw}px;height:${chh}px`
  // 先放大到不小於螢幕的整數倍，每個像素才會一樣大
  // 手機鏡頭會拉近 1.25 或 1.5 倍，畫布用 4 的倍數，拉近後每個像素還是一樣大
  const zoom = touchMode ? Math.max(4, Math.round(k * dpr / 4) * 4) : Math.max(1, Math.ceil(k * dpr - 0.05))
  low.width = hud.width = W; low.height = hud.height = VIEW_H
  canvas.width = W * zoom; canvas.height = VIEW_H * zoom
  const pad = getComputedStyle(document.getElementById('safe')!)
  const inset = (v: string) => Math.max(0, (parseFloat(v) || 0) - left) / k
  view = { W, insetL: inset(pad.paddingLeft), insetR: inset(pad.paddingRight) }
  if (h > w && w <= 820) pause()
}

let last = performance.now()
function frame(now: number) {
  const dt = now - last
  last = now
  const playing = mode === 'fight' && !paused
  touch.show(touchMode && playing && !fight.over)
  touch.superReady(fight.s.fighters[0].meter >= MAX_METER)
  if (mode !== 'select' && !paused) fight.advance(dt, () => keyboard.read() | touch.read(fight.s.fighters[0].facing))
  if (mode === 'title' && fight.over) fight = demo()
  if (playing && fight.over && (resultWait += dt) > 500) {
    mode = 'result'
    const w = fight.s.matchWinner!
    showResult(w, w >= 0 ? CHARS[fight.s.fighters[w].char].name : '', start, select, title)
  }
  if (mode === 'select') drawPreviews()
  else {
    over.clearRect(0, 0, view.W, VIEW_H)
    const r = fight.draw(c, over, view.W, view.insetL, view.insetR, touchMode)
    screen.imageSmoothingEnabled = false
    screen.drawImage(low, r.x, r.y, r.w, r.h, 0, 0, canvas.width, canvas.height)
    if (!fight.o.demo) screen.drawImage(hud, 0, 0, canvas.width, canvas.height)
  }
  requestAnimationFrame(frame)
}

addEventListener('resize', resize)
addEventListener('pointerdown', e => { unlockAudio(); if (e.pointerType === 'touch' && !touchMode) { touchMode = true; resize() } })
addEventListener('keydown', e => {
  unlockAudio()
  if (e.code === 'Escape') { if (paused) resume(); else pause(); return }
  if (uiOpen()) navKey(e)
  else if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
})
addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })

resize()
title()
requestAnimationFrame(frame)

// 開發時方便在瀏覽器主控台檢查
if (import.meta.env.DEV) Object.assign(window, { hf: { get fight() { return fight }, view: () => view, start, choice, get paused() { return paused } } })
