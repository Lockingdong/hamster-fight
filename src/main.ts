import './style.css'
import type { Difficulty } from './ai/cpu'
import { playMusic } from './audio/music'
import { unlockAudio } from './audio/sfx'
import { CHAR_IDS, CHARS } from './fighters'
import { Keyboard } from './input/keyboard'
import { Touch } from './input/touch'
import { MAX_W, MIN_W, STAGE_IDS, STAGE_NAMES, VIEW_H } from './render/stage'
import { Fight, type FightOpts } from './screens/fight'
import { Talk, type TalkOpts } from './screens/talk'
import { clearUi, drawPreviews, drawTalk, navKey, showFinale, showHero, showPause, showResult, showSelect, showStageResult, showTalk, showTitle, uiOpen, type Choice } from './screens/ui'
import { MAX_METER } from './sim/state'
import { beat, begin, ease, load, next, roster, store, unlocked, type Hero, type Save } from './story/progress'
import { BOSS_HP, HOME, ROUTES, SKILL } from './story/script'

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

let touchMode = matchMedia('(pointer: coarse)').matches
let view = { W: MIN_W, insetL: 0, insetR: 0 }
let mode: 'title' | 'select' | 'talk' | 'fight' | 'result' = 'title'
let paused = false
let resultWait = 0
const choice: Choice = { you: 'mochi', foe: 'random', level: 'easy', stage: 'random' }
/** 闖關進度，每次改變都存起來 */
let save = load()
const heroChoice: { hero: Hero; level: Difficulty } = { hero: 'mochi', level: 'easy' }
/** 目前這場是闖關還是自由對戰 */
let story = false
let talk: Talk | null = null
let firstClear = false
let fight = demo()

const keyboard = new Keyboard()
const touch = new Touch(document.getElementById('touch')!, () => pause())

function demo() {
  const p1 = pick(CHAR_IDS)
  return new Fight({ p1, p2: pick(CHAR_IDS.filter(x => x !== p1)), stage: pick(STAGE_IDS), level: 'normal', seed: seed(), demo: true })
}
function keep(s: Save) { save = s; store(s) }

function title() {
  mode = 'title'
  paused = false
  fight = demo()
  showTitle(touchMode, { ids: roster(save), story: hero, resume: save.run ? proceed : null, free: select })
}

// ---- 自由對戰 ----

function select() {
  mode = 'select'
  paused = false
  showSelect(choice, roster(save), start, title)
}
function start() {
  const ids = roster(save), others = ids.filter(x => x !== choice.you)
  story = false
  play({
    p1: choice.you, p2: choice.foe === 'random' ? pick(others) : choice.foe,
    stage: choice.stage === 'random' ? pick([...STAGE_IDS, ...(unlocked(save) ? ['storeroom' as const] : [])]) : choice.stage, level: choice.level, seed: seed(), debug,
  })
}
function play(o: FightOpts) {
  fight = new Fight(o)
  mode = 'fight'
  paused = false
  resultWait = 0
  keyboard.reset()
  touch.reset()
  clearUi()
}

// ---- 闖關 ----

function hero() {
  mode = 'select'
  paused = false
  showHero(heroChoice, save.cleared, () => {
    keep(begin(save, heroChoice.hero, heroChoice.level))
    say({ lines: ROUTES[heroChoice.hero].opening, stage: 'kitchen', left: heroChoice.hero, jar: 'empty' }, '過冬瓜子失竊案', chapter)
  }, title)
}
/** 從存檔的地方接下去 */
function proceed() {
  if (!save.run) { title(); return }
  if (save.run.won) aftermath()
  else chapter()
}
const here = () => { const r = save.run!, ch = ROUTES[r.hero].chapters[r.stage]; return { r, ch, stage: HOME[ch.foe], tag: `第 ${r.stage + 1} 關・${STAGE_NAMES[HOME[ch.foe]]}` } }
function chapter() {
  const { r, ch, stage, tag } = here()
  say({ lines: ch.before, stage, left: r.hero, right: ch.foe }, tag, battle)
}
function battle() {
  const { r, ch, stage } = here()
  story = true
  play({ p1: r.hero, p2: ch.foe, stage, level: SKILL[r.level][r.stage], seed: seed(), debug, hp2: ch.foe === 'sesame' ? BOSS_HP[r.level] : undefined })
}
function aftermath() {
  const { r, ch, stage, tag } = here(), last = ch.foe === 'sesame'
  if (last) firstClear ||= save.cleared.length === 1 && save.cleared[0] === r.hero
  say({ lines: ch.after, stage, left: r.hero, right: ch.foe }, tag, last ? ending : () => { keep(next(save)); chapter() })
}
function ending() {
  const r = save.run!
  say({ lines: ROUTES[r.hero].ending, stage: 'kitchen', left: r.hero, right: 'sesame', jar: 'full' }, '結局', () => {
    keep(next(save))
    const first = firstClear
    firstClear = false
    mode = 'result'
    showFinale(r.hero, first, () => { choice.you = 'sesame'; select() }, hero, title)
  })
}
function say(o: TalkOpts, tag: string, done: () => void) {
  mode = 'talk'
  paused = false
  talk = new Talk(o)
  showTalk(talk, tag, done)
}
/** 闖關打完一場。沒贏就留在同一關，可以一直重打 */
function judge(win: boolean, draw: boolean) {
  const { r, ch } = here()
  if (win) {
    const before = save.cleared.length
    keep(beat(save))
    firstClear = before === 0 && save.cleared.length === 1
    showStageResult({ title: `第 ${r.stage + 1} 關過關！`, note: `${CHARS[ch.foe].name}好像有話要說`, main: '聽聽看', go: aftermath, ease: null, quit: title })
  } else showStageResult({
    title: draw ? '平手！' : '差一點！', note: draw ? '要贏過對方才能過關' : `${CHARS[ch.foe].name}還不肯說，再試一次吧`, main: '再打一次', go: battle,
    ease: r.level === 'easy' ? null : () => { keep(ease(save)); battle() }, quit: title,
  })
}

function pause() {
  if (mode !== 'fight' || paused || fight.over) return
  paused = true
  showPause(fight.o.p1, touchMode, story ? '回標題' : '換角色', resume, story ? title : select)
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
  // 手機鏡頭會拉近 1.25 或 1.5 倍，畫布用 4 的倍數；電腦只有劇情會拉近 1.5 倍，用 2 的倍數，每個像素就還是一樣大
  const zoom = touchMode ? Math.max(4, Math.round(k * dpr / 4) * 4) : Math.max(2, Math.ceil((k * dpr - 0.05) / 2) * 2)
  low.width = hud.width = W; low.height = hud.height = VIEW_H
  canvas.width = W * zoom; canvas.height = VIEW_H * zoom
  const pad = getComputedStyle(document.getElementById('safe')!)
  const inset = (v: string) => Math.max(0, (parseFloat(v) || 0) - left) / k
  view = { W, insetL: inset(pad.paddingLeft), insetR: inset(pad.paddingRight) }
  if (h > w && w <= 820) pause()
}

let last = performance.now(), talkWait = 0
function frame(now: number) {
  const dt = now - last
  last = now
  const playing = mode === 'fight' && !paused
  touch.show(touchMode && playing && !fight.over)
  touch.superReady(fight.s.fighters[0].meter >= MAX_METER)
  if (mode === 'talk') { for (talkWait = Math.min(100, talkWait + dt); talkWait >= 1000 / 60 - 0.6; talkWait -= 1000 / 60) talk!.tick() }
  else if (mode !== 'select' && !paused) fight.advance(dt, () => keyboard.read() | touch.read(fight.s.fighters[0].facing))
  playMusic(mode === 'fight' && !paused && !fight.over ? fight.s : null)
  if (mode === 'title' && fight.over) fight = demo()
  if (playing && fight.over && (resultWait += dt) > 500) {
    mode = 'result'
    const w = fight.s.matchWinner!
    if (story) judge(w === 0, w < 0)
    else showResult(w, w >= 0 ? CHARS[fight.s.fighters[w].char].name : '', start, select, title)
  }
  drawPreviews()
  screen.imageSmoothingEnabled = false
  if (mode === 'talk') {
    talk!.draw(c, view.W)
    drawTalk()
    const r = talk!.crop(view.W)
    screen.drawImage(low, r.x, r.y, r.w, r.h, 0, 0, canvas.width, canvas.height)
  } else if (mode !== 'select') {
    over.clearRect(0, 0, view.W, VIEW_H)
    const r = fight.draw(c, over, view.W, view.insetL, view.insetR, touchMode)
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
if (import.meta.env.DEV) Object.assign(window, { hf: { get fight() { return fight }, view: () => view, start, choice, battle, get mode() { return mode }, get save() { return save }, get paused() { return paused } } })
