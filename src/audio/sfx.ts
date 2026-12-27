import type { GameEvent } from '../sim/state'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noise: AudioBuffer | null = null
let muted = false
try { muted = localStorage.getItem('hf-muted') === '1' } catch { /* 無痕模式可能不給用 */ }

export const isMuted = () => muted
export function setMuted(m: boolean) {
  muted = m
  if (master) master.gain.value = m ? 0 : 0.5
  try { localStorage.setItem('hf-muted', m ? '1' : '0') } catch { /* 同上 */ }
}

/** 瀏覽器規定要由使用者操作後才能出聲，所以在第一次點擊或按鍵時呼叫 */
export function unlockAudio() {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.5
    master.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') void ctx.resume()
}

function tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0) {
  if (!ctx || !master || muted) return
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(f0, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(g).connect(master); o.start(t); o.stop(t + dur)
}
function hiss(freq: number, dur: number, vol: number, type: BiquadFilterType = 'lowpass') {
  if (!ctx || !master || !noise || muted) return
  const t = ctx.currentTime, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  n.buffer = noise; f.type = type; f.frequency.value = freq
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  n.connect(f).connect(g).connect(master); n.start(t, Math.random() * 0.2, dur)
}
const squeak = (base: number, vol = 0.12) => { tone('triangle', base, base * 1.5, 0.07, vol); tone('triangle', base * 1.4, base * 0.8, 0.1, vol, 0.06) }

export const uiMove = () => tone('square', 620, 700, 0.05, 0.05)
export const uiOk = () => { tone('square', 660, 660, 0.06, 0.07); tone('square', 990, 990, 0.1, 0.07, 0.06) }

export function playEvents(events: GameEvent[]) {
  for (const e of events) switch (e.type) {
    case 'hit':
      hiss(700 + e.power * 200, 0.1 + e.power * 0.05, 0.5 + e.power * 0.15)
      tone('sine', 190 - e.power * 20, 45, 0.12 + e.power * 0.06, 0.6)
      squeak(1300 + Math.random() * 500, 0.06 + e.power * 0.03); break
    case 'block': hiss(2600, 0.07, 0.25, 'bandpass'); tone('square', 320, 190, 0.07, 0.09); break
    case 'swing': hiss(1500 - e.power * 200, 0.09, 0.12, 'bandpass'); break
    case 'jump': tone('sine', 280, 560, 0.12, 0.12); break
    case 'dash': hiss(1100, e.power ? 0.06 : 0.13, e.power ? 0.06 : 0.15, 'bandpass'); break
    case 'shoot': tone('square', 760, 260, 0.1, 0.09); break
    case 'poof': hiss(1900, 0.08, 0.12); break
    case 'throw': tone('sawtooth', 200, 420, 0.16, 0.12); break
    case 'tech': tone('square', 520, 820, 0.1, 0.12); break
    case 'fall': hiss(300, 0.2, 0.4 + e.power * 0.15); tone('sine', 95, 38, 0.22, 0.6); break
    case 'super': tone('sawtooth', 190, 1300, 0.5, 0.14); squeak(1700, 0.18); break
    case 'ko': tone('sawtooth', 640, 70, 0.8, 0.2); hiss(500, 0.5, 0.6); break
    case 'roundStart': tone('square', 440, 440, 0.12, 0.08); break
    case 'fight': tone('square', 660, 660, 0.09, 0.1); tone('square', 990, 990, 0.22, 0.1, 0.1); break
    case 'timeup': tone('square', 500, 300, 0.4, 0.12); break
  }
}
