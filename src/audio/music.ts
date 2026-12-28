import type { MatchState } from '../sim/state'
import { isMuted } from './sfx'
import { hiss, inSong, now, songLevel, tone } from './synth'

/** 對戰曲：平時只有鼓和貝斯，有人快輸了才加入主旋律並加快 */
let on = true
try {
  const v = localStorage.getItem('hf-music')
  // 以前只有一個開關。那時關掉聲音的人，音樂也先關著；馬上存起來，之後兩個開關就互不影響
  on = v === null ? !isMuted() : v === '1'
  if (v === null) localStorage.setItem('hf-music', on ? '1' : '0')
} catch { /* 無痕模式可能不給用 */ }

export const isMusicOn = () => on
export function setMusic(v: boolean) {
  on = v
  try { localStorage.setItem('hf-music', v ? '1' : '0') } catch { /* 同上 */ }
}

/** 血量比例低於這裡就進入緊張段落 */
const DANGER = 0.3
/** 整首的音量，要比輕攻擊小聲 */
const LEVEL = 0.36
const CALM_BPM = 150, HOT_BPM = 174
export const tense = (s: Pick<MatchState, 'fighters'>) => s.fighters.some(f => f.hp / f.maxHp < DANGER)

// ---- 曲譜：八小節，一小節 16 格 ----
const A = 55
const note = (root: number, semi: number) => root * 2 ** (semi / 12)
/** 太鼓：X 重、x 輕。奇數和偶數小節輪流，最後一小節是過門 */
const DON = ['X..x..x.X..x....', 'X..x..x.X.x.x.x.', 'X.xxX.xxX.xxXXXX']
/** 鼓邊與拍點 */
const KA = '....x.......x..x'
const KICK = 'x...x...x...x...'
const ROOTS = [0, 0, -4, -2, 0, 0, -4, -5]
/** 貝斯：數字是根音以上幾個半音，. 是休息 */
const BASS = ['0', '.', '0', '0', '.', '0', '12', '.', '0', '.', '0', '0', '7', '.', '10', '12']
/** E 是大三和弦，最後一格改用八度才不會打架 */
const BASS_LAST = ['0', '.', '0', '0', '.', '0', '12', '.', '0', '.', '0', '0', '7', '.', '7', '12']
/** 主旋律：[第幾格, 比 A 高幾個半音, 長度幾格] */
const LEAD: [number, number, number][][] = [
  [[0, 12, 3], [3, 10, 3], [6, 7, 2], [8, 10, 2], [10, 12, 6]],
  [[0, 12, 3], [3, 15, 3], [6, 12, 2], [8, 10, 2], [10, 7, 2], [12, 5, 4]],
  [[0, 8, 3], [3, 12, 3], [6, 15, 2], [8, 12, 4], [12, 8, 4]],
  [[0, 10, 3], [3, 14, 3], [6, 17, 2], [8, 14, 4], [12, 10, 4]],
  [[0, 12, 3], [3, 10, 3], [6, 7, 2], [8, 10, 2], [10, 12, 6]],
  [[0, 12, 2], [2, 15, 2], [4, 17, 2], [6, 19, 4], [10, 17, 2], [12, 15, 4]],
  [[0, 20, 3], [3, 19, 3], [6, 15, 2], [8, 12, 4], [12, 15, 4]],
  [[0, 19, 3], [3, 14, 3], [6, 11, 2], [8, 7, 4], [12, 11, 2], [14, 14, 2]],
]

/** 排第 n 格的所有聲音，t 是開始的時間點，len 是一格幾秒 */
function strike(n: number, t: number, len: number, hot: boolean) {
  const bar = (n >> 4) % 8, i = n % 16
  const don = DON[bar === 7 ? 2 : bar % 2][i]
  if (don !== '.') {
    const big = don === 'X'
    tone({ type: 'triangle', from: big ? 150 : 190, to: big ? 58 : 85, fall: 0.07, dur: big ? 0.24 : 0.12, vol: big ? 0.3 : 0.15, dirty: big, when: t })
  }
  if (KICK[i] !== '.') tone({ type: 'sine', from: 160, to: 48, fall: 0.05, dur: 0.14, vol: 0.34, when: t })
  if (KA[i] !== '.') hiss({ type: 'bandpass', from: 1900, q: 1.8, dur: 0.07, vol: 0.3, when: t })
  // 高頻的碎拍，緊張時每格都有
  if (hot || i % 4 === 2) hiss({ type: 'highpass', from: 8000, dur: i % 4 === 2 ? 0.05 : 0.022, vol: i % 4 === 2 ? 0.11 : 0.06, when: t })
  const b = (bar === 7 ? BASS_LAST : BASS)[i]
  if (b !== '.') tone({ type: 'triangle', from: note(A, ROOTS[bar] + +b), to: note(A, ROOTS[bar] + +b), dur: len * 1.5, vol: 0.17, dirty: true, when: t })
  if (!hot) return
  if (n % 128 === 0) hiss({ type: 'highpass', from: 5000, dur: 0.7, vol: 0.12, when: t })
  for (const [at, semi, long] of LEAD[bar]) if (at === i) {
    const f = note(440, semi)
    tone({ type: 'square', from: f, to: f, dur: len * long * 1.25, vol: 0.13, when: t })
    tone({ type: 'sawtooth', from: f * 1.006, to: f * 1.006, dur: len * long, vol: 0.075, when: t })
  }
}

/** 先排好這麼多秒的聲音，畫面偶爾卡一下也不會斷拍 */
const AHEAD = 0.2
let match: MatchState | null = null
let playing = false, step = 0, next = 0, bpm = CALM_BPM, lead = false

/** 每次更新畫面時呼叫。s 是正在打的對戰，沒在打或暫停時給 null */
export function playMusic(s: MatchState | null) {
  const go = !!s && on && now() > 0
  if (s && s !== match) { match = s; step = 0; bpm = CALM_BPM; lead = false }
  // 第一回合喊「開打」才進音樂
  const live = go && !(s.phase === 'intro' && s.round === 1)
  if (live !== playing) {
    playing = live
    songLevel(live ? LEVEL : 0)
    if (live) next = now() + 0.03
  }
  if (!live) return
  const t = now(), hot = tense(s)
  // 卡太久就從現在接著打，不要一口氣補播
  if (next < t) next = t + 0.02
  inSong(() => {
    while (next < t + AHEAD) {
      // 主旋律等到小節開頭才進出，速度則慢慢推上去
      if (step % 16 === 0) lead = hot
      bpm += ((hot ? HOT_BPM : CALM_BPM) - bpm) * 0.08
      const len = 15 / bpm
      strike(step, next, len, lead)
      next += len
      step++
    }
  })
}
