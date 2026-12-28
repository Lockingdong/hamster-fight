import { CHARS, type CharId } from '../fighters'
import type { GameEvent, MatchState } from '../sim/state'
import { giveWay, hiss, hush, now, open, silence, tone, upFront } from './synth'

let ctx: AudioContext | null = null
let muted = false
try { muted = localStorage.getItem('hf-muted') === '1' } catch { /* 無痕模式可能不給用 */ }
silence(muted)

export const isMuted = () => muted
export function setMuted(m: boolean) {
  muted = m
  silence(m)
  try { localStorage.setItem('hf-muted', m ? '1' : '0') } catch { /* 同上 */ }
}

/** 瀏覽器規定要由使用者操作後才能出聲，所以在第一次點擊或按鍵時呼叫 */
export function unlockAudio() {
  if (!ctx) { ctx = new AudioContext(); open(ctx) }
  if (ctx.state === 'suspended') void ctx.resume()
}

// ---- 打擊聲 ------------------------------------------------------------
// 每一下疊三層：crack 是開頭的「啪」，body 是帶破音的「砰」，weight 是低頻重量

/** 每次音高差一點點，連打才不會像機關槍 */
const vary = () => 0.93 + Math.random() * 0.14

function crack(vol: number, bright: number, dur: number) {
  hiss({ type: 'highpass', from: bright, dur, vol })
  tone({ type: 'square', from: bright * 0.8, to: 240, dur: 0.022, vol: vol * 0.45 })
}
function body(vol: number, f: number, dur: number) {
  tone({ type: 'triangle', from: f, to: f * 0.3, dur, vol, dirty: true })
  hiss({ from: f * 5, to: f * 1.2, dur: dur * 0.8, vol: vol * 1.1 })
}
function weight(vol: number, f: number, dur: number) {
  tone({ type: 'sine', from: f * 2.6, to: f, fall: 0.05, dur, vol })
}
/** 碎裂：幾顆錯開的細小雜訊 */
function shards(n: number, vol: number, r: number) {
  for (let i = 0; i < n; i++) hiss({ type: 'bandpass', from: (2600 + Math.random() * 3600) * r, q: 5, dur: 0.02 + Math.random() * 0.025, vol: vol * (1 - i / n * 0.6), at: i * 0.014 + Math.random() * 0.01 })
}

let squeaked = -1
/** 挨打的一方吱一聲，體型越大越低沉。晚一點點出聲，才不會蓋住「啪」 */
function squeak(char: CharId, vol: number) {
  if (now() - squeaked < 0.25 && now() >= squeaked) return
  squeaked = now()
  const f = 1500 * CHARS[char].size ** -2.2 * vary()
  tone({ type: 'triangle', from: f, to: f * 1.6, dur: 0.07, vol, at: 0.045 })
  tone({ type: 'triangle', from: f * 1.5, to: f * 0.75, dur: 0.13, vol, at: 0.105 })
}

/** 連段第幾下對應的音高倍率：每下升兩個半音，第 6 下封頂 */
export const climb = (combo: number) => 2 ** (Math.min(Math.max(combo - 1, 0), 5) / 6)
/** 必殺技發動後還沒打中過；第一下打中要炸開 */
const armed = [false, false]

/** 必殺技炸開：最重的一擊，加上一陣陣的低頻餘震 */
function blast(r: number) {
  crack(1.2, 1900 * r, 0.05); body(1.1, 180 * r, 0.3); weight(1.4, 40 * r, 0.6)
  shards(10, 0.9, r); hiss({ from: 1400, to: 70, dur: 0.65, vol: 0.9, at: 0.03 })
  for (let i = 0; i < 3; i++) tone({ type: 'triangle', from: 62 - i * 7, to: 34, dur: 0.26, vol: 0.5 - i * 0.13, at: 0.22 + i * 0.17, dirty: true })
}

function hit(e: GameEvent, char: CharId, combo: number) {
  // 連段中少一點隨機，才聽得出一下比一下高。低頻不跟著升，不然會越打越輕
  const up = climb(combo), r = 1 + (vary() - 1) * (combo > 1 ? 0.25 : 1), k = r * up, p = e.power
  if (up > 1 && e.by !== 'throw') tone({ type: 'triangle', from: 540 * k, to: 510 * k, dur: 0.14, vol: 0.5 })
  switch (e.by) {
    case 'shot':
      crack(0.6, 3000 * k, 0.02); shards(p > 1 ? 9 : 6, 1.3, k)
      body(0.4 + p * 0.08, 270 * k, 0.09); weight(0.35 + p * 0.1, 75 * r, 0.12)
      break
    case 'throw':
      crack(0.6, 1500 * r, 0.03); body(0.85, 150 * r, 0.24); weight(1.2, 44 * r, 0.42)
      hiss({ from: 420, to: 90, dur: 0.38, vol: 0.8, at: 0.02 })
      break
    case 'super': {
      const first = armed[1 - e.who]
      armed[1 - e.who] = false
      // 多段必殺技中間每下短促，才留得出空間給第一下和最後一擊
      if (first || p > 1) blast(r)
      else { crack(0.75, 2600 * k, 0.022); body(0.6, 230 * k, 0.09); weight(0.6, 64 * r, 0.12) }
      break
    }
    default:
      if (p < 2) { crack(0.7, 2900 * k, 0.018); body(0.42, 290 * k, 0.07); weight(0.35, 85 * r, 0.09) }
      else {
        // 接在連段後面的重擊是收尾，前面疊得越多，低頻越重越長
        const end = Math.min(Math.max(combo - 1, 0), 5) / 5
        crack(1 + end * 0.2, 2100 * k, 0.034); body(0.85 + end * 0.2, 205 * r, 0.15 + end * 0.08); weight(1 + end * 0.5, 52 * r, 0.26 + end * 0.2)
      }
  }
  if (p > 1) giveWay(0.3, 0.16 + p * 0.05)
  if (p > 1 || e.by === 'super') squeak(char, p > 1 ? 0.22 : 0.13)
}

/** 發動必殺技：畫面定格 0.8 秒，其他聲音抽空，只剩往上吸的蓄力聲；留一小段全靜，再轟的一聲放出去 */
function charge(e: GameEvent, char: CharId) {
  armed[e.who] = true
  hush({ vol: 0.04, cutoff: 500, secs: 0.8, back: 0.01 })
  upFront(() => {
    squeak(char, 0.14)
    hiss({ type: 'bandpass', from: 250, to: 5200, q: 2.2, dur: 0.72, vol: 0.9, swell: true })
    tone({ type: 'sawtooth', from: 70, to: 560, dur: 0.72, vol: 0.16, swell: true })
    tone({ type: 'sine', from: 140, to: 1120, dur: 0.72, vol: 0.14, swell: true })
    // 氣放出去的轟聲：只有低頻和氣流，沒有「啪」，才不會搶走打中的那一下
    tone({ type: 'sine', from: 150, to: 38, fall: 0.09, dur: 0.5, vol: 0.95, at: 0.8 })
    tone({ type: 'triangle', from: 110, to: 40, dur: 0.3, vol: 0.5, at: 0.8, dirty: true })
    hiss({ from: 1800, to: 90, dur: 0.45, vol: 0.6, at: 0.8 })
  })
}
/** KO：最後一擊之後其他聲音悶住，只剩低沉的迴響，慢動作結束（約 1.5 秒）再恢復 */
function ko() {
  hush({ vol: 0.55, cutoff: 260, secs: 1.5, wait: 0.05, back: 0.12 })
  upFront(() => {
    crack(1.2, 1500, 0.06); body(1.1, 130, 0.4); weight(1.5, 36, 0.9)
    for (let i = 0; i < 4; i++) tone({ type: 'sine', from: 74, to: 46, dur: 0.5, vol: 0.55 * 0.62 ** i, at: 0.3 + i * 0.3 })
    hiss({ from: 320, to: 60, dur: 1.5, vol: 0.55, at: 0.04 })
  })
}

function block(e: GameEvent) {
  // power 是停頓格數，重攻擊大約 10 以上
  const r = vary(), heavy = e.power >= 10
  hiss({ type: 'bandpass', from: 1700 * r, q: 2, dur: 0.045, vol: heavy ? 1 : 0.7 })
  tone({ type: 'square', from: 430 * r, to: 300 * r, dur: 0.05, vol: 0.13 })
  tone({ type: 'triangle', from: 240 * r, to: 110, dur: heavy ? 0.12 : 0.07, vol: heavy ? 0.55 : 0.35 })
}
/** 揮空：頻率先高後低掃過去，越重越低越長 */
function swing(p: number) {
  const k = Math.min(p, 3), r = vary()
  hiss({ type: 'bandpass', from: (3000 - k * 500) * r, to: (1100 - k * 200) * r, q: 1.6, dur: 0.07 + k * 0.03, vol: 0.28 + k * 0.08 })
}
function fall(p: number) {
  const r = vary()
  body(0.35 + p * 0.15, (150 - p * 12) * r, 0.12 + p * 0.05); weight(0.6 + p * 0.2, (56 - p * 5) * r, 0.18 + p * 0.09)
  hiss({ from: 500, to: 120, dur: 0.16 + p * 0.08, vol: 0.35 + p * 0.12 })
}

// ---- 其他 --------------------------------------------------------------

/** 平坦的電子音，選單和裁判用 */
const beep = (f: number, dur: number, vol: number, at = 0, to = f) => tone({ type: 'square', from: f, to, dur, vol, at })
export const uiMove = () => upFront(() => beep(620, 0.05, 0.04, 0, 700))
export const uiOk = () => upFront(() => { beep(660, 0.06, 0.055); beep(990, 0.1, 0.055, 0.06) })

export function playEvents(s: Pick<MatchState, 'events' | 'fighters'>) {
  for (const e of s.events) switch (e.type) {
    case 'hit': {
      const f = s.fighters[e.who], play = () => hit(e, f.char, f.combo)
      // 最後一擊要完整聽到，不能跟著被悶住
      if (s.events.some(x => x.type === 'ko')) upFront(play); else play()
      break
    }
    case 'block': block(e); break
    case 'swing': swing(e.power); break
    case 'jump': tone({ type: 'sine', from: 280, to: 560, dur: 0.12, vol: 0.1 }); break
    case 'dash': hiss({ type: 'bandpass', from: 1100, dur: e.power ? 0.06 : 0.13, vol: e.power ? 0.05 : 0.13 }); break
    case 'shoot': beep(760, 0.1, 0.07, 0, 260); break
    case 'poof': hiss({ from: 1900, dur: 0.08, vol: 0.12 }); shards(3, 0.35, 1); break
    case 'throw': swing(3); tone({ type: 'sawtooth', from: 200, to: 420, dur: 0.16, vol: 0.09 }); break
    case 'tech': block(e); beep(520, 0.1, 0.1, 0, 820); break
    case 'fall': fall(e.power); break
    case 'super': charge(e, s.fighters[e.who].char); break
    case 'ko': ko(); break
    case 'roundStart': armed.fill(false); beep(440, 0.12, 0.065); break
    case 'fight': beep(660, 0.09, 0.08); beep(990, 0.22, 0.08, 0.1); break
    case 'timeup': beep(500, 0.4, 0.1, 0, 300); break
  }
}
