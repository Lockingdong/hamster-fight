import type { CharId } from '../fighters'
import { FLOOR } from './stage'

export type Kind = 'spark' | 'dust' | 'star' | 'ring' | 'crumb' | 'wave' | 'pull' | 'streak' | 'beam' | 'shard' | 'rock'
export interface Spec {
  kind: Kind; x: number; y: number
  vx?: number; vy?: number; g?: number; life?: number; size?: number; col?: string; turn?: number
  /** 壓扁的程度，1 是正圓；beam 用 0 表示只畫細線 */
  flat?: number
  /** 晚幾格才出現 */
  wait?: number
  /** 畫在倉鼠後面 */
  back?: boolean
  tone?: Tone
}
/** 角色色，由亮到暗 */
export interface Tone { hi: string; mid: string; lo: string; deep: string }

/** 特效的形狀五隻共用，只用顏色分辨是誰打的 */
export const TONES: Record<CharId, Tone> = {
  mochi: { hi: '#fff6c0', mid: '#ffb02e', lo: '#ff5a1f', deep: '#7a1a0c' },
  flash: { hi: '#f2fcff', mid: '#6fd0ff', lo: '#2f7dff', deep: '#14245e' },
  daifuku: { hi: '#f6e6ff', mid: '#c98cff', lo: '#7b3fd6', deep: '#2c1058' },
  pepper: { hi: '#f1ffe0', mid: '#8fe6a0', lo: '#35b56f', deep: '#0f4a35' },
  sesame: { hi: '#ffd0d0', mid: '#ff4a5e', lo: '#a3122e', deep: '#1c0610' },
}

export const R = (a: number, b: number) => a + Math.random() * (b - a)
const many = (n: number, make: (i: number) => Spec): Spec[] => Array.from({ length: Math.round(n) }, (_, i) => make(i))
/** 往某個方向飛的速度，turn 是 0 到 1 圈 */
const fly = (turn: number, v: number) => ({ vx: Math.cos(turn * Math.PI * 2) * v, vy: Math.sin(turn * Math.PI * 2) * v })

/** 命中時往外噴的光刺、光點和碎石。s：1 重攻擊、2 特殊技、3 必殺技最後一擊與 KO */
export function burstOf(tone: Tone, x: number, y: number, s: number): Spec[] {
  const n = 4 + s * 4
  return [
    ...many(n, i => ({ kind: 'shard', x, y, ...fly((i + R(0, 0.8)) / n, R(2.4, 3.4 + s * 1.3)), life: R(11, 14 + s * 4), size: R(8, 10 + s * 5), tone })),
    ...many(3 + s * 6, i => ({ kind: 'spark', x, y, ...fly(R(0, 1), R(1.2, 2.6 + s)), life: R(14, 20 + s * 4), size: i % 3 ? 2 : 3, col: i % 2 ? tone.hi : tone.mid })),
    ...(FLOOR - y < 90 ? many(s * 3, () => ({ kind: 'rock', x: x + R(-12, 12) * s, y: FLOOR - 1, vx: R(-1, 1) * s * 0.7, vy: R(-2, -1) - s * 0.6, g: 0.13, life: R(20, 32), size: R(2, 3 + s * 0.7) })) : []),
  ]
}

/** 鬥氣：從腳下往上衝的細長光線，每次呼叫冒出一小批。s：1 特殊技、2 以上是必殺技 */
export function auraOf(tone: Tone, x: number, y: number, s: number): Spec[] {
  const wide = 22 + s * 5
  return [
    ...many(s * 1.1, () => {
      // 粗的都在倉鼠後面，前面只留一像素的細線，才不會擋住身體
      const front = Math.random() < 0.2
      return { kind: 'beam', x: x + R(-1, 1) * wide, y: y + R(-8, 2), vy: -R(2.4, 3.2 + s * 0.8), life: R(12, 18), size: R(16, 22 + s * 9), flat: front ? 0 : 1, back: !front, tone }
    }),
    ...many(s * 0.4, () => ({ kind: 'spark', x: x + R(-1, 1) * wide, y: y - R(0, 20), vy: -R(1.4, 2.8), life: R(12, 22), size: 2, col: tone.hi })),
  ]
}

/** 飛行道具後面拖著的光點 */
export function trailOf(tone: Tone, x: number, y: number, big: boolean): Spec[] {
  return many(big ? 2 : 1, i => ({ kind: 'spark', x: x + R(-3, 3), y: y + R(-4, 4), vx: R(-0.3, 0.3), vy: R(-0.3, 0.3), life: big ? R(12, 18) : R(9, 14), size: big ? 4 : 3, col: i ? tone.hi : tone.mid, back: true }))
}
