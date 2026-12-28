/** 聲音的線路與基本音源。怎麼組成各種音效寫在 sfx.ts */
let ctx: BaseAudioContext | null = null
/** 一般聲音走 world，可以整個壓低或變悶；front 不受影響，留給蓄力、最後一擊和選單 */
let world: GainNode, front: GainNode, out: GainNode
/** 音樂自己一路：song 管播放與停止，dip 是重擊時讓位。之後和 world 一起被壓低、變悶 */
let song: GainNode, dip: GainNode
let muffle: BiquadFilterNode, duck: GainNode
const OPEN = 18000
let noise: AudioBuffer, grit: Float32Array<ArrayBuffer>
let silent = false

const curve = (drive: number) => Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * drive) / Math.tanh(drive))

/** 接好線路：world 加音樂（可悶、可壓低）和 front → 壓縮器（夠響）→ 柔性削峰（不爆音）→ 總音量 */
export function open(c: BaseAudioContext) {
  ctx = c
  grit = curve(5)
  world = out = c.createGain(); front = c.createGain(); duck = c.createGain()
  muffle = c.createBiquadFilter()
  muffle.type = 'lowpass'; muffle.frequency.value = OPEN
  const press = c.createDynamicsCompressor(), clip = c.createWaveShaper()
  press.threshold.value = -16; press.knee.value = 8; press.ratio.value = 5
  // 起音留幾毫秒不壓，開頭的「啪」才會跳出來
  press.attack.value = 0.004; press.release.value = 0.11
  clip.curve = curve(1.6)
  const master = c.createGain()
  master.gain.value = 0.8
  song = c.createGain(); dip = c.createGain()
  song.gain.value = 0
  song.connect(dip).connect(muffle)
  world.gain.value = front.gain.value = silent ? 0 : 1
  world.connect(muffle).connect(duck).connect(press)
  front.connect(press).connect(clip).connect(master).connect(c.destination)
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
}
export const now = () => ctx?.currentTime ?? 0
/** 關掉音效，不影響音樂 */
export function silence(m: boolean) {
  silent = m
  if (ctx) world.gain.value = front.gain.value = m ? 0 : 1
}

/** 裡面發出的聲音走音樂那一路 */
export function inSong(play: () => void) {
  if (!ctx) return
  out = song
  try { play() } finally { out = world }
}
/** 音樂淡入或收掉 */
export function songLevel(v: number) {
  if (!ctx) return
  song.gain.cancelScheduledValues(ctx.currentTime)
  glide(song.gain, v, 0, 0.03)
}
/** 重擊時音樂讓位一下 */
export function giveWay(vol: number, secs: number) {
  if (!ctx) return
  dip.gain.cancelScheduledValues(ctx.currentTime)
  glide(dip.gain, vol, 0, 0.008)
  glide(dip.gain, 1, secs, 0.09)
}

/** 裡面發出的聲音不會被壓低或變悶 */
export function upFront(play: () => void) {
  if (!ctx) return
  out = front
  try { play() } finally { out = world }
}
/** 過 wait 秒後，用大約 3 倍 ease 的時間滑過去。從當下的值接著走，中途被別的效果打斷也不會有雜音 */
const glide = (p: AudioParam, v: number, wait: number, ease: number) => p.setTargetAtTime(v, ctx!.currentTime + wait, ease)
/** world 在 secs 秒內的音量和悶度，時間到自己恢復 */
export function hush(o: { vol: number; cutoff: number; secs: number; wait?: number; back: number }) {
  if (!ctx) return
  const t = ctx.currentTime, wait = o.wait ?? 0
  for (const [p, v, normal] of [[duck.gain, o.vol, 1], [muffle.frequency, o.cutoff, OPEN]] as const) {
    p.cancelScheduledValues(t)
    glide(p, v, wait, 0.015)
    glide(p, normal, o.secs, o.back)
  }
}

interface Common {
  dur: number; vol: number
  /** 晚幾秒開始 */
  at?: number
  /** 直接指定開始的時間點，音樂排節拍用 */
  when?: number
  /** 加破音。會長出中頻，手機喇叭才聽得到低音的厚度 */
  dirty?: boolean
  /** 反過來由小到大，最後突然收掉 */
  swell?: boolean
}
function shape(c: BaseAudioContext, src: AudioNode, o: Common, t: number) {
  const g = c.createGain()
  if (o.swell) {
    g.gain.setValueAtTime(0.004, t)
    g.gain.exponentialRampToValueAtTime(o.vol, t + o.dur - 0.015)
    g.gain.linearRampToValueAtTime(0, t + o.dur)
  } else {
    g.gain.setValueAtTime(o.vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + o.dur)
  }
  if (o.dirty) { const w = c.createWaveShaper(); w.curve = grit; src.connect(w).connect(g) } else src.connect(g)
  g.connect(out)
}
/** 有音高的聲音，從 from 滑到 to；fall 是滑完需要的秒數，不寫就滑滿整段 */
export function tone(o: Common & { type: OscillatorType; from: number; to: number; fall?: number }) {
  if (!ctx || (silent && out !== song)) return
  const t = o.when ?? ctx.currentTime + (o.at ?? 0), s = ctx.createOscillator()
  s.type = o.type
  s.frequency.setValueAtTime(o.from, t)
  s.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + (o.fall ?? o.dur))
  shape(ctx, s, o, t)
  s.start(t); s.stop(t + o.dur)
}
/** 雜訊，濾波頻率從 from 滑到 to */
export function hiss(o: Common & { type?: BiquadFilterType; from: number; to?: number; q?: number }) {
  if (!ctx || (silent && out !== song)) return
  const t = o.when ?? ctx.currentTime + (o.at ?? 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter()
  s.buffer = noise; s.loop = true
  f.type = o.type ?? 'lowpass'; f.Q.value = o.q ?? 0.8
  f.frequency.setValueAtTime(o.from, t)
  f.frequency.exponentialRampToValueAtTime(o.to ?? o.from, t + o.dur)
  s.connect(f)
  shape(ctx, f, o, t)
  s.start(t, Math.random() * 0.5); s.stop(t + o.dur)
}
