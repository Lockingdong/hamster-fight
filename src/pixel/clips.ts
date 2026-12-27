import type { PoseId } from '../fighters/types'
import type { PixelPose } from './hamster'

type P = PixelPose
/** 站立系 */
const up = (o: Partial<P> = {}): P => ({
  rump: [-0.5, -16.5, 20.5, 14], chest: [0.5, -32, 17, 12], head: [1.5, -47], tilt: -0.06, turn: 0.5,
  handN: [1, -28], handF: [9, -30], footN: [-8, 0], footF: [12, -1], ...o,
})
/** 四腳著地系 */
const down = (o: Partial<P> = {}): P => ({
  rump: [-15, -17.5, 21, 16.5], chest: [7, -16, 17, 14], head: [26, -17], tilt: 0.1,
  handN: [13, -1], handF: [20, -1], footN: [-14, -1], footF: [-6, -1], ...o,
})
/** 縮成球，每格轉四分之一圈 */
const ball = (o: Partial<P> = {}): P => ({ ...up(), rump: [0, -20, 19, 19], ball: true, pivot: [0, -20], ...o })
/** 仰躺在地上，四腳朝天 */
const back = (o: Partial<P> = {}): P => up({
  rot: -1.5, pivot: [0, -17], rump: [-2, -10, 18.5, 13], chest: [-2, -25, 16, 12], head: [-1, -39], tilt: -0.1, turn: 0.45,
  handN: [9, -27], handF: [18, -32], footN: [10, 1], footF: [17, 0], eye: 'ko', mouth: 'open', ears: 0.6, ...o,
})

/** 一段動作：每格停 t 個 1/60 秒 */
export interface Loop { t: number; frames: P[] }

export const LOOPS = {
  idle: { t: 11, frames: [
    up({ wind: 0 }),
    up({ chest: [0.5, -32.6, 17.4, 12.3], head: [1.5, -47.8], handN: [1, -28.8], handF: [9, -30.8], wind: 1.5 }),
    up({ rump: [-0.5, -16.8, 20.2, 14.3], chest: [0.5, -33.2, 17.6, 12.5], head: [1.5, -48.6], handN: [1, -29.5], handF: [9, -31.5], wind: 3.1 }),
    up({ chest: [0.5, -32.6, 17.4, 12.3], head: [1.5, -47.8], handN: [1, -28.8], handF: [9, -30.8], wind: 4.7 }),
  ] },
  // 搖搖擺擺地走，重心跟著踩地的那隻腳
  walk: { t: 6, frames: [
    up({ footN: [-12, 0], footF: [15, -1], rump: [0, -16, 20.5, 13.6], chest: [1.5, -31, 17, 12], head: [3, -45.6], handN: [4, -28], handF: [7, -29], wind: 0, gust: 0.3 }),
    up({ footN: [-10, -4], footF: [12, -1], rump: [1, -17, 20.2, 14], chest: [2.5, -32.6, 17, 12], head: [4, -47.6], tilt: -0.02, handN: [3, -29], handF: [8, -31], wind: 1, gust: 0.35 }),
    up({ footN: [-6, -5], footF: [9, -1], rump: [1.5, -17.6, 20, 14.2], chest: [2.5, -33.4, 17, 12], head: [4, -48.6], tilt: 0, handN: [1, -30], handF: [10, -31], wind: 2.1, gust: 0.35 }),
    up({ footN: [-3, 0], footF: [7, -1], rump: [0, -16, 20.5, 13.6], chest: [1.5, -31, 17, 12], head: [3, -45.6], handN: [-1, -27], handF: [12, -30], wind: 3.1, gust: 0.3 }),
    up({ footN: [-5, 0], footF: [9, -5], rump: [-1, -17, 20.2, 14], chest: [0.5, -32.6, 17, 12], head: [2, -47.6], tilt: -0.1, handN: [0, -28], handF: [12, -31], wind: 4.2, gust: 0.35 }),
    up({ footN: [-8, 0], footF: [14, -6], rump: [-1, -17.6, 20, 14.2], chest: [0.5, -33.4, 17, 12], head: [2, -48.6], tilt: -0.1, handN: [2, -29], handF: [9, -31], wind: 5.2, gust: 0.35 }),
  ] },
  crouch: { t: 16, frames: [
    down({ wind: 0 }),
    down({ rump: [-15, -18, 21.2, 16.8], chest: [7, -16.4, 17.2, 14.2], head: [26, -17.6], wind: 2 }),
  ] },
  // 四腳奔跑：縮、蹬、飛、落
  dash: { t: 4, frames: [
    down({ rump: [-9, -20, 19, 17.5], chest: [8, -17, 16, 14], head: [25, -19], tilt: 0.16, handN: [6, -1], handF: [11, -1], footN: [2, -1], footF: [7, -1], ears: 0.7, wind: 0, gust: 0.8 }),
    down({ rump: [-10, -19, 20, 16], chest: [11, -20, 16.5, 14], head: [28, -23], tilt: 0, handN: [24, -7], handF: [30, -9], footN: [-22, -1], footF: [-15, -1], ears: 0.9, wind: 1.2, gust: 0.9 }),
    down({ rump: [-11, -24, 20.5, 15], chest: [12, -24, 17, 13.5], head: [31, -26], tilt: 0.02, handN: [31, -13], handF: [37, -15], footN: [-31, -14], footF: [-25, -12], ears: 1, wind: 2.4, gust: 1, fx: 'rush' }),
    down({ rump: [-13, -22, 21, 15.5], chest: [10, -18, 17, 13.5], head: [28, -18], tilt: 0.2, handN: [23, -1], handF: [28, -1], footN: [-22, -9], footF: [-16, -7], ears: 0.8, wind: 3.6, gust: 0.9 }),
  ] },
  backdash: { t: 9, frames: [
    up({ rump: [3, -20, 20, 14], chest: [-3, -35, 17, 12], head: [-5, -49], tilt: -0.12, footN: [2, -7], footF: [21, -10], handN: [4, -33], handF: [15, -36], ears: 0.3 }),
    up({ rump: [1, -17, 20.5, 13.6], chest: [-2, -31.5, 17, 12], head: [-3, -45.6], tilt: 0, footN: [-6, 0], footF: [16, -4], handN: [2, -28], handF: [11, -31] }),
  ] },
  squash: { t: 9, frames: [
    up({ rump: [-0.5, -13.5, 22.5, 12], chest: [0, -25, 18.5, 11], head: [1, -38], tilt: 0.02, footN: [-10, 0], footF: [13, -1], handN: [2, -20], handF: [10, -21], ears: 0.5 }),
  ] },
  rise: { t: 9, frames: [
    up({ rump: [-1, -17, 18.5, 15], chest: [1, -34, 16, 13], head: [3, -50.5], tilt: -0.16, handN: [6, -40], handF: [16, -46], footN: [-9, 3], footF: [6, 4], ears: 0.9, wind: 4.5 }),
  ] },
  float: { t: 9, frames: [
    up({ rump: [-1, -19, 20, 14], chest: [1, -33, 17, 12], head: [3, -47.5], handN: [-1, -33], handF: [14, -35], footN: [-9, -6], footF: [13, -8], wind: 2 }),
  ] },
  fall: { t: 9, frames: [
    up({ rump: [0, -20, 20.5, 14], chest: [1, -33, 17.5, 12], head: [3, -46], tilt: 0.12, handN: [-5, -37], handF: [17, -40], footN: [-11, -4], footF: [15, -5], ears: 0.2, wind: 1.2, gust: 0.4 }),
  ] },
  hurt: { t: 7, frames: [
    up({ rump: [-3, -16, 21, 13.8], chest: [-9, -30.5, 17.5, 12], head: [-15, -43], tilt: -0.5, turn: 0.3, handN: [2, -36], handF: [16, -40], footN: [-9, 0], footF: [13, -4], eye: 'hurt', mouth: 'open', ears: 1, wind: 1 }),
    up({ rump: [-5, -15.5, 21, 13.5], chest: [-10, -29, 17.5, 12], head: [-14, -41.5], tilt: -0.36, turn: 0.35, handN: [0, -31], handF: [12, -35], footN: [-11, 0], footF: [11, -2], eye: 'hurt', mouth: 'open', ears: 1, wind: 2.2 }),
    up({ rump: [-3, -15.8, 20.8, 13.8], chest: [-4, -30, 17.2, 12], head: [-4, -44], tilt: -0.02, turn: 0.45, handN: [0, -27], handF: [9, -29], eye: 'shut', ears: 0.5, wind: 3.6 }),
  ] },
  hurtLow: { t: 9, frames: [
    down({ rump: [-18, -17, 21, 16], chest: [1, -17, 17, 14], head: [17, -21], tilt: -0.4, handN: [12, -6], handF: [20, -9], eye: 'hurt', mouth: 'open', ears: 1 }),
    down({ rump: [-17, -17, 21, 16], chest: [3, -16, 17, 14], head: [21, -18], tilt: -0.1, handN: [11, -1], handF: [18, -2], eye: 'hurt', ears: 0.8 }),
  ] },
  // 兩隻前腳擋在臉前，縮起身體
  guard: { t: 9, frames: [
    up({ rump: [-3, -15.5, 21, 13.5], chest: [-4, -30, 17, 12], head: [-4, -43], tilt: 0.14, turn: 0.5, handN: [6, -36], handF: [9, -40], eye: 'shut', ears: 0.8, guard: true }),
  ] },
  guardLow: { t: 9, frames: [
    down({ rump: [-16, -16, 21, 15.5], chest: [3, -15, 17, 13.5], head: [20, -15], tilt: 0.3, handN: [27, -10], handF: [32, -13], eye: 'shut', ears: 1 }),
  ] },
  thrown: { t: 4, frames: [-0.5, -1.2, -1.9, -2.6, -3.1].map(rot => up({ rot, eye: 'hurt', mouth: 'open', ears: 1, turn: 0.4, handN: [5, -38], handF: [18, -40], footN: [-10, 1], footF: [14, 1] })) },
  // 被打飛：往後翻
  flyUp: { t: 9, frames: [
    up({ rot: -0.75, turn: 0.35, tilt: -0.3, head: [-1, -47], handN: [6, -38], handF: [19, -41], footN: [-7, 2], footF: [16, -2], eye: 'hurt', mouth: 'open', ears: 1 }),
  ] },
  flyDown: { t: 9, frames: [
    up({ rot: -1.3, turn: 0.35, tilt: -0.25, head: [-1, -47], handN: [7, -37], handF: [20, -40], footN: [-6, 2], footF: [17, -1], eye: 'hurt', mouth: 'open', ears: 1 }),
  ] },
  lying: { t: 14, frames: [back(), back({ handF: [18, -30], footF: [17, 1] })] },
  getup: { t: 7, frames: [
    down({ rump: [-10, -16, 21, 15], chest: [5, -14, 17, 12.5], head: [21, -13], tilt: 0.35, handN: [12, -1], handF: [18, -1], eye: 'shut', ears: 1 }),
    up({ rump: [-1, -14.5, 21.5, 13], chest: [1, -27, 18, 11.5], head: [3, -40], tilt: 0.12, handN: [4, -22], handF: [12, -23], eye: 'shut', ears: 0.6 }),
  ] },
  win: { t: 8, frames: [
    up({ rump: [-0.5, -14.5, 21.5, 13], chest: [0.5, -28, 17.5, 11.5], head: [1.5, -42.5], turn: 0.3, cheer: true, handN: [-26, -38], handF: [23, -39], eye: 'happy', puff: 0.3 }),
    up({ rump: [-0.5, -20, 19.5, 14.5], chest: [0.5, -36.5, 16.5, 12.5], head: [1.5, -52], turn: 0.3, tilt: -0.1, cheer: true, handN: [-26, -50], handF: [23, -51], footN: [-9, -2], footF: [12, -3], eye: 'happy', mouth: 'open', wind: 2, puff: 0.3 }),
    up({ rump: [-0.5, -24, 20, 14.5], chest: [0.5, -40, 16.5, 12.5], head: [1.5, -55.5], turn: 0.3, tilt: -0.1, cheer: true, handN: [-25.5, -55], handF: [22.5, -56], footN: [-11, -9], footF: [14, -10], eye: 'happy', mouth: 'open', wind: 4, puff: 0.3 }),
    up({ rump: [-0.5, -20, 19.5, 14.5], chest: [0.5, -36, 16.5, 12.5], head: [1.5, -51.5], turn: 0.3, tilt: -0.05, cheer: true, handN: [-26.5, -48.5], handF: [23.5, -49.5], footN: [-9, -2], footF: [12, -3], eye: 'happy', mouth: 'open', wind: 5, puff: 0.3 }),
  ] },
  lose: { t: 26, frames: [
    up({ rump: [-1, -14.5, 21.5, 13], chest: [0, -27, 18, 11.5], head: [3, -38.5], tilt: 0.24, handN: [3, -20], handF: [11, -21], eye: 'shut', ears: 1 }),
    up({ rump: [-1, -14.2, 21.8, 12.8], chest: [0, -26.4, 18, 11.3], head: [3, -37.6], tilt: 0.28, handN: [3, -19.5], handF: [11, -20.5], eye: 'shut', ears: 1 }),
  ] },
} satisfies Record<string, Loop>

/**
 * 招式。依判定框的時段自動換格：wind 是打中前、hit 是判定中、rec 是收招。
 * loop 有值時 hit 每隔幾格輪播一次，用在連續攻擊。
 */
export interface Clip { wind: P[]; hit: P[]; rec: P[]; loop?: number }

const sit = LOOPS.crouch.frames[0], stand = LOOPS.idle.frames[0]

export const CLIPS: Record<PoseId, Clip> = {
  // 後仰舉爪，再往前撲抓下去
  punch: {
    wind: [up({ rump: [-3, -15.5, 21, 13.5], chest: [-5, -30, 17, 12], head: [-4, -44.5], tilt: -0.16, turn: 0.4, handN: [-2, -30], handF: [13, -45], ears: 0.4, wind: 1 })],
    hit: [up({ rump: [6, -16.5, 21, 13.5], chest: [15, -29, 17.5, 11.5], head: [20, -42], tilt: 0.12, turn: 0.85, handN: [24, -26], handF: [38, -30], footN: [-9, 0], footF: [22, -1], mouth: 'bite', ears: 0.8, wind: 2, gust: 0.9, fx: 'claw' })],
    rec: [
      up({ rump: [7, -16, 21.5, 13.2], chest: [16, -27.5, 17.5, 11.5], head: [21, -39.5], tilt: 0.22, turn: 0.85, handN: [23, -19], handF: [34, -17], footN: [-9, 0], footF: [22, -1], mouth: 'bite', ears: 0.8, wind: 3, gust: 0.5 }),
      up({ rump: [2, -16, 20.8, 13.8], chest: [6, -30, 17, 12], head: [8, -44], tilt: 0.04, turn: 0.65, handN: [6, -25], handF: [16, -26], footN: [-8, 0], footF: [16, -1], ears: 0.3, wind: 4 }),
    ],
  },
  // 蹲低蓄力，整隻飛出去用頭和肩膀撞
  kick: {
    wind: [
      up({ rump: [-4, -14.5, 21.5, 13], chest: [-4, -27.5, 17.5, 11.5], head: [-2, -41], tilt: 0.05, handN: [0, -23], handF: [8, -24], ears: 0.5, wind: 0.6 }),
      up({ rump: [-9, -13, 22.5, 12], chest: [-9, -23.5, 18.5, 11], head: [-6, -35], tilt: 0.14, turn: 0.8, handN: [-6, -18], handF: [3, -18], footN: [-14, 0], footF: [7, -1], ears: 1, puff: 0.5, eye: 'shut', wind: 1.6 }),
      down({ rump: [2, -21, 20.5, 15.5], chest: [19, -26, 17, 14], head: [34, -32], tilt: -0.12, handN: [28, -14], handF: [34, -16], footN: [-22, -2], footF: [-14, -2], ears: 1, mouth: 'open', wind: 2.4, gust: 1 }),
    ],
    hit: [down({ rump: [15, -26, 20, 16], chest: [32, -28, 17.5, 14.5], head: [46, -29], tilt: 0.12, handN: [39, -16], handF: [45, -18], footN: [-5, -17], footF: [1, -14], ears: 1, mouth: 'open', puff: 0.4, wind: 3.2, gust: 1, fx: 'rush' })],
    rec: [
      down({ rump: [5, -20, 21, 16], chest: [23, -16.5, 17, 13.5], head: [38, -17], tilt: 0.24, handN: [30, -1], handF: [36, -1], footN: [-6, -5], footF: [0, -4], ears: 0.6, wind: 4.2, gust: 0.4 }),
      down({ rump: [-4, -17, 20.5, 16], chest: [13, -18, 17, 14], head: [27, -23], tilt: 0.02, handN: [18, -3], handF: [24, -4], footN: [-5, -1], footF: [3, -1], ears: 0.3, wind: 5, gust: 0.2 }),
      up({ rump: [0, -15.5, 21, 13.5], chest: [4, -29, 17.2, 11.8], head: [6, -43], tilt: 0.06, turn: 0.65, handN: [4, -24], handF: [13, -25], ears: 0.1, wind: 5.8 }),
    ],
  },
  // 低頭往前咬腳
  lowpunch: {
    wind: [down({ rump: [-18, -18, 20.5, 16.8], chest: [2, -16, 17, 14], head: [19, -19], tilt: -0.1, handN: [9, -1], handF: [16, -1], ears: 0.6 })],
    hit: [down({ rump: [-8, -17.5, 21, 15.5], chest: [15, -14, 17, 12.5], head: [35, -12], tilt: 0.26, handN: [21, -1], handF: [28, -1], footN: [-12, -1], footF: [-4, -1], mouth: 'bite', ears: 1, gust: 0.7, fx: 'spit' })],
    rec: [
      down({ rump: [-9, -17.5, 21, 15.8], chest: [13, -14.5, 17, 13], head: [32, -13], tilt: 0.2, handN: [19, -1], handF: [26, -1], ears: 0.8, gust: 0.3 }),
      sit,
    ],
  },
  // 肚子貼地往前滑
  sweep: {
    wind: [
      down({ rump: [-20, -17.5, 20.5, 16.8], chest: [-1, -16.5, 17, 14], head: [15, -19], tilt: 0.05, handN: [7, -1], handF: [14, -1], footN: [-16, -1], ears: 0.8 }),
      down({ rump: [-21, -16, 21, 15.5], chest: [-2, -14.5, 17.5, 13.5], head: [14, -15], tilt: 0.2, handN: [6, -1], handF: [13, -1], footN: [-20, -1], ears: 1, eye: 'shut' }),
    ],
    hit: [down({ rump: [2, -13, 22, 12.5], chest: [25, -12, 18, 11.5], head: [43, -12], tilt: 0.12, handN: [42, -3], handF: [49, -4], footN: [-23, -4], footF: [-17, -3], mouth: 'open', ears: 1, gust: 1, wind: 2, fx: 'slide' })],
    rec: [
      down({ rump: [0, -13.5, 22, 13], chest: [22, -12, 18, 12], head: [40, -11], tilt: 0.2, handN: [38, -2], handF: [44, -3], footN: [-22, -3], footF: [-16, -2], ears: 0.8, gust: 0.5 }),
      down({ rump: [-7, -16, 21.5, 15], chest: [14, -14, 17.5, 13], head: [32, -14], tilt: 0.16, handN: [20, -1], handF: [27, -1], ears: 0.5 }),
      sit,
    ],
  },
  airpunch: {
    wind: [up({ rump: [-2, -20, 20, 14], chest: [-1, -34, 17, 12], head: [1, -48], tilt: -0.1, turn: 0.6, handN: [1, -34], handF: [16, -46], footN: [-9, -7], footF: [12, -9], ears: 0.4 })],
    hit: [up({ rump: [0, -22, 20, 14], chest: [8, -32, 17, 12], head: [13, -43], tilt: 0.3, turn: 0.85, handN: [18, -24], handF: [29, -23], footN: [-13, -9], footF: [8, -10], mouth: 'bite', ears: 0.9, gust: 0.8, wind: 2, fx: 'claw' })],
    rec: [LOOPS.fall.frames[0]],
  },
  // 攤開四肢用肚子重壓
  airkick: {
    wind: [up({ rump: [-1, -22, 19, 15], chest: [0, -35, 16.5, 12.5], head: [2, -49.5], tilt: -0.14, handN: [3, -38], handF: [13, -42], footN: [-6, -12], footF: [9, -14], ears: 0.6, eye: 'shut', puff: 0.4 })],
    hit: [down({ rump: [-6, -14, 22, 14.5], chest: [15, -15, 18.5, 13], head: [32, -21], tilt: -0.1, handN: [31, -7], handF: [41, -14], footN: [-26, -7], footF: [-14, -2], mouth: 'open', ears: 0.2, wind: 4, gust: 0.6 })],
    rec: [LOOPS.fall.frames[0]],
  },
  // 咬住再往後甩
  throw: {
    wind: [up({ rump: [4, -16.5, 21, 13.5], chest: [11, -30, 17, 12], head: [15, -43], tilt: 0.06, turn: 0.85, handN: [16, -30], handF: [27, -36], footF: [18, -1], mouth: 'bite', ears: 0.6 })],
    hit: [
      up({ rump: [5, -16, 21.5, 13.5], chest: [14, -28.5, 17.5, 11.8], head: [19, -40], tilt: 0.2, turn: 0.85, handN: [18, -24], handF: [30, -26], footF: [21, -1], mouth: 'bite', ears: 0.9 }),
      up({ rump: [0, -16.5, 21, 14], chest: [1, -32, 17, 12.3], head: [2, -47], tilt: -0.42, turn: 0.8, handN: [7, -38], handF: [16, -46], mouth: 'bite', ears: 0.9, eye: 'shut', wind: 3 }),
      up({ rump: [2, -15.5, 21.5, 13.4], chest: [10, -28, 17.5, 11.8], head: [16, -40], tilt: 0.34, turn: 0.85, handN: [18, -22], handF: [29, -21], footF: [19, -1], mouth: 'open', ears: 0.7, wind: 2, gust: 0.8 }),
    ],
    rec: [up({ rump: [1, -16, 21, 13.8], chest: [4, -30, 17, 12], head: [6, -44], turn: 0.6, handN: [4, -26], handF: [14, -27] })],
  },
  // 鼓起頰囊，往前噴
  cast: {
    wind: [
      up({ rump: [-2, -16, 21, 13.8], chest: [-4, -31, 17, 12], head: [-4, -46], tilt: -0.12, puff: 0.5, handN: [-1, -30], handF: [8, -33], eye: 'shut' }),
      up({ rump: [-4, -15.5, 21.5, 13.5], chest: [-7, -30, 17.5, 12], head: [-9, -45], tilt: -0.24, puff: 1.25, handN: [-5, -30], handF: [5, -34], eye: 'shut', ears: 0.5 }),
    ],
    hit: [up({ rump: [3, -16.5, 20.5, 13.8], chest: [9, -30.5, 17, 12], head: [15, -43], tilt: 0.1, turn: 0.95, handN: [4, -25], handF: [13, -24], footF: [16, -1], mouth: 'open', ears: 1, gust: 0.8, wind: 2, fx: 'spit' })],
    rec: [
      up({ rump: [2, -16, 20.8, 13.8], chest: [6, -30, 17, 12], head: [10, -43], tilt: 0.14, turn: 0.85, handN: [4, -25], handF: [14, -25], ears: 0.6 }),
      up({ rump: [1, -16.2, 20.6, 13.9], chest: [3, -31, 17, 12], head: [5, -45.5], turn: 0.65, handN: [2, -27], handF: [11, -28] }),
    ],
  },
  barrage: {
    loop: 3,
    wind: [up({ rump: [-4, -15.5, 21.5, 13.6], chest: [-7, -30, 17.5, 12.2], head: [-8, -45.5], tilt: -0.24, puff: 1.6, handN: [-5, -29], handF: [6, -34], eye: 'shut', ears: 0.6 })],
    hit: [
      up({ rump: [2, -16.2, 21, 13.8], chest: [7, -30.5, 17, 12], head: [13, -43], tilt: 0.08, turn: 0.95, puff: 0.7, handN: [3, -25], handF: [12, -25], footF: [16, -1], mouth: 'open', ears: 1, gust: 1, wind: 1, fx: 'spit' }),
      up({ rump: [0, -16, 21.2, 13.8], chest: [3, -30.5, 17.2, 12], head: [7, -44], tilt: -0.04, turn: 0.95, puff: 1.2, handN: [1, -26], handF: [10, -27], footF: [15, -1], mouth: 'open', ears: 0.9, gust: 1, wind: 3 }),
    ],
    rec: [
      up({ rump: [1, -15, 21.5, 13], chest: [4, -28, 17.5, 11.5], head: [8, -40.5], tilt: 0.24, turn: 0.8, handN: [4, -21], handF: [13, -21], eye: 'shut', ears: 0.6 }),
      stand,
    ],
  },
  // 鼓著頰囊往上頂
  uppercut: {
    wind: [up({ rump: [-1, -13, 22, 12], chest: [0, -24, 18.5, 11], head: [2, -36], tilt: 0.16, puff: 0.7, handN: [2, -18], handF: [10, -19], footN: [-10, 0], footF: [12, -1], eye: 'shut', ears: 0.8 })],
    hit: [up({ rump: [-1, -18, 18, 15.5], chest: [5, -36.5, 16, 13.5], head: [10, -54], tilt: -0.5, turn: 0.75, puff: 1.2, handN: [11, -45], handF: [21, -58], footN: [-12, 2], footF: [3, 3], mouth: 'open', ears: 1, wind: 5, gust: 0.1 })],
    rec: [LOOPS.float.frames[0], LOOPS.fall.frames[0]],
  },
  // 四腳貼地衝刺撞擊
  lunge: {
    loop: 3,
    wind: [
      down({ rump: [-13, -18, 20, 16.5], chest: [5, -15, 17, 13], head: [22, -14], tilt: 0.2, handN: [13, -1], handF: [19, -1], ears: 0.6 }),
      down({ rump: [-16, -20, 19.5, 17], chest: [1, -15, 17, 13], head: [17, -12.5], tilt: 0.3, handN: [11, -1], handF: [17, -1], footN: [-13, -1], ears: 1, eye: 'shut' }),
    ],
    hit: [
      down({ rump: [-9, -23, 20.5, 14.5], chest: [14, -23, 17, 13], head: [33, -24], tilt: 0.08, handN: [33, -13], handF: [39, -15], footN: [-31, -14], footF: [-25, -12], mouth: 'open', ears: 1, wind: 2.4, gust: 1, fx: 'rush' }),
      down({ rump: [-7, -21, 19.5, 16], chest: [13, -21, 16.5, 13.5], head: [31, -23], tilt: 0.12, handN: [16, -4], handF: [22, -5], footN: [-6, -3], footF: [0, -4], mouth: 'open', ears: 1, wind: 0.6, gust: 1, fx: 'rush' }),
    ],
    rec: [
      down({ rump: [-8, -18, 21, 16], chest: [13, -17, 17, 13.5], head: [30, -19], tilt: 0.1, handN: [24, -1], handF: [30, -1], footN: [-9, -1], footF: [-2, -1], ears: 0.6, gust: 0.6 }),
      up({ rump: [0, -15.5, 21, 13.5], chest: [3, -29, 17.2, 11.8], head: [5, -43], tilt: 0.06, turn: 0.65, handN: [4, -24], handF: [13, -25] }),
    ],
  },
  // 縮成球在空中旋轉
  spin: {
    loop: 2,
    wind: [LOOPS.squash.frames[0]],
    hit: Array.from({ length: 8 }, (_, i) => ball({ rot: i * Math.PI / 4, fx: 'spin' })),
    rec: [LOOPS.fall.frames[0]],
  },
  roll: {
    loop: 3,
    wind: [
      up({ rump: [-2, -14, 22, 12.5], chest: [0, -25, 18.5, 11.5], head: [4, -36], tilt: 0.3, turn: 0.8, handN: [4, -19], handF: [12, -20], eye: 'shut', ears: 0.9 }),
      ball({ rump: [0, -18, 21, 17.5] }),
    ],
    hit: Array.from({ length: 8 }, (_, i) => ball({ rot: i * Math.PI / 4, fx: i % 2 ? undefined : 'spin' })),
    rec: [
      up({ rump: [0, -14.5, 21.5, 13], chest: [2, -27, 18, 11.5], head: [4, -40], tilt: 0.1, handN: [3, -21], handF: [12, -22], eye: 'shut', ears: 0.5 }),
      stand,
    ],
  },
  // 張開雙手抱住，舉高再摔下
  grab: {
    wind: [up({ rump: [-2, -15.5, 21, 13.5], chest: [-3, -30, 17.5, 12], head: [-2, -44.5], tilt: -0.1, turn: 0.6, handN: [-9, -40], handF: [18, -44], mouth: 'open', ears: 0.4 })],
    hit: [
      up({ rump: [5, -16, 21, 13.5], chest: [13, -29, 17.5, 12], head: [18, -42], tilt: 0.12, turn: 0.85, handN: [24, -30], handF: [35, -36], footF: [21, -1], mouth: 'open', ears: 0.6 }),
      up({ rump: [0, -17, 21, 14], chest: [1, -33, 17, 12.5], head: [1, -48], tilt: -0.3, turn: 0.7, handN: [14, -44], handF: [22, -56], mouth: 'open', eye: 'shut', ears: 0.4 }),
      up({ rump: [3, -15, 21.5, 13], chest: [12, -27, 17.5, 11.5], head: [18, -38], tilt: 0.36, turn: 0.85, handN: [22, -18], handF: [33, -16], footF: [20, -1], mouth: 'open', ears: 0.8, gust: 0.8 }),
    ],
    rec: [up({ rump: [1, -16, 21, 13.8], chest: [4, -30, 17, 12], head: [6, -44], turn: 0.6, handN: [4, -26], handF: [14, -27] })],
  },
  lob: {
    wind: [
      up({ rump: [-2, -16, 21, 13.8], chest: [-5, -31, 17, 12], head: [-5, -45], tilt: -0.14, turn: 0.4, handN: [-2, -30], handF: [6, -42] }),
      up({ rump: [-4, -15.8, 21, 13.8], chest: [-8, -31, 17, 12], head: [-9, -45], tilt: -0.24, turn: 0.4, handN: [-2, -30], handF: [9, -52], footF: [13, -4], ears: 0.4 }),
    ],
    hit: [up({ rump: [4, -16.2, 20.8, 13.8], chest: [11, -30, 17, 12], head: [16, -43], tilt: 0.14, turn: 0.85, handN: [10, -26], handF: [33, -40], footF: [19, -1], mouth: 'open', ears: 0.7, gust: 0.6 })],
    rec: [up({ rump: [2, -16, 20.8, 13.8], chest: [6, -30, 17, 12], head: [9, -44], tilt: 0.06, turn: 0.7, handN: [6, -25], handF: [20, -26], footF: [16, -1] })],
  },
  place: {
    wind: [
      up({ rump: [-2, -15.5, 21, 13.5], chest: [-3, -30, 17, 12], head: [-2, -44], puff: 0.6, handN: [1, -29], handF: [9, -32], eye: 'shut' }),
      down({ rump: [-10, -18, 20.5, 16.5], chest: [9, -17, 17, 13.5], head: [26, -19], tilt: 0.1, puff: 0.8, handN: [18, -4], handF: [25, -6] }),
    ],
    hit: [down({ rump: [-6, -19, 20.5, 16.5], chest: [15, -15, 17, 12.5], head: [33, -13], tilt: 0.32, handN: [30, -2], handF: [38, -3], footN: [-11, -1], footF: [-3, -1], mouth: 'open', ears: 0.6 })],
    rec: [
      down({ rump: [-7, -18, 20.5, 16.5], chest: [13, -16, 17, 13], head: [30, -17], tilt: 0.1, handN: [24, -1], handF: [30, -1] }),
      up({ rump: [0, -15.5, 21, 13.5], chest: [3, -29, 17.2, 11.8], head: [5, -43], tilt: 0.06, turn: 0.65, handN: [4, -24], handF: [13, -25] }),
    ],
  },
  // 左右爪輪流亂抓
  flurry: {
    loop: 3,
    wind: [down({ rump: [-9, -20, 20, 16], chest: [10, -20, 16.5, 13.5], head: [27, -22], tilt: 0.06, handN: [18, -3], handF: [24, -5], footN: [-20, -1], footF: [-13, -1], ears: 1, gust: 0.9, fx: 'rush' })],
    hit: [
      up({ rump: [6, -16.5, 20.5, 13.5], chest: [15, -29, 17, 11.5], head: [20, -42], tilt: 0.1, turn: 0.9, handN: [20, -30], handF: [40, -30], footN: [-9, 0], footF: [22, -1], mouth: 'bite', ears: 1, wind: 1, gust: 1, fx: 'claw' }),
      up({ rump: [7, -16, 20.5, 13.3], chest: [16, -28, 17, 11.5], head: [22, -40.5], tilt: 0.18, turn: 0.95, handN: [33, -24], handF: [27, -40], footN: [-7, 0], footF: [23, -1], mouth: 'open', ears: 1, wind: 3, gust: 1 }),
      up({ rump: [5, -16.5, 20.5, 13.5], chest: [14, -30, 17, 11.8], head: [18, -43.5], tilt: 0.02, turn: 0.9, handN: [18, -27], handF: [40, -36], footN: [-10, 0], footF: [20, -1], mouth: 'bite', ears: 1, wind: 5, gust: 1, fx: 'claw2' }),
    ],
    rec: [up({ rump: [2, -16, 20.8, 13.8], chest: [6, -30, 17, 12], head: [9, -44], tilt: 0.06, turn: 0.7, handN: [6, -25], handF: [16, -26], footF: [16, -1], ears: 0.4 }), stand],
  },
  // 越變越大，跳起來用肚子壓下去
  giant: {
    wind: [1.25, 1.55, 1.85].map(grow => up({ grow, rump: [-1, -18, 19.5, 15], chest: [1, -34, 16.5, 13], head: [3, -49.5], tilt: -0.14, handN: [-10, -44], handF: [18, -48], footN: [-9, 0], footF: [9, 0], mouth: 'open', ears: 0.6, puff: 0.5, wind: 4 })),
    hit: [down({ grow: 1.85, rump: [-13, -15, 22.5, 15.5], chest: [10, -16, 19, 14], head: [27, -23], tilt: -0.1, handN: [28, -5], handF: [36, -13], footN: [-31, -6], footF: [-20, -1], mouth: 'open', ears: 0.2, puff: 0.5 })],
    rec: [up({ grow: 1.35, rump: [-0.5, -13.5, 22.5, 12], chest: [0, -25, 18.5, 11], head: [1, -38], footN: [-10, 0], footF: [13, -1], handN: [2, -20], handF: [10, -21] })],
  },
  // 高舉雙手，叫堅果掉下來
  rain: {
    loop: 7,
    wind: [up({ rump: [-1, -15, 21.3, 13.3], chest: [-1, -28.5, 17.5, 11.8], head: [0, -42.5], tilt: 0.06, handN: [2, -23], handF: [10, -24], eye: 'shut' })],
    hit: [
      up({ rump: [-0.5, -17, 20, 14.3], chest: [0, -33.5, 16.8, 12.3], head: [1, -48.5], tilt: -0.2, turn: 0.35, guard: true, handN: [-27, -44], handF: [19, -52], mouth: 'open', wind: 2 }),
      up({ rump: [-0.5, -18, 19.8, 14.5], chest: [0, -35, 16.6, 12.5], head: [1, -50.5], tilt: -0.24, turn: 0.35, guard: true, handN: [-25, -50], handF: [17, -57], footN: [-8, -2], footF: [12, -3], mouth: 'open', wind: 4 }),
    ],
    rec: [stand],
  },
  // 鼓滿頰囊，用力把瓜子撒出去
  scatter: {
    wind: [
      up({ rump: [-3, -15.5, 21.5, 13.5], chest: [-6, -30, 17.5, 12], head: [-7, -45], tilt: -0.2, turn: 0.45, puff: 0.9, handN: [-12, -34], handF: [2, -38], eye: 'shut', ears: 0.4 }),
      up({ rump: [-5, -15.2, 22, 13.3], chest: [-9, -29.5, 18, 12], head: [-11, -44], tilt: -0.3, turn: 0.45, puff: 1.6, handN: [-18, -38], handF: [-1, -44], footF: [12, -4], eye: 'shut', ears: 0.8 }),
    ],
    hit: [up({ rump: [4, -16.2, 21, 13.8], chest: [11, -30, 17.2, 12], head: [17, -43], tilt: 0.08, turn: 0.95, puff: 0.3, handN: [16, -28], handF: [33, -27], footF: [20, -1], mouth: 'bite', ears: 1, gust: 1, wind: 2, fx: 'spit' })],
    rec: [
      up({ rump: [3, -16, 21, 13.8], chest: [8, -30, 17.2, 12], head: [12, -43], tilt: 0.14, turn: 0.85, handN: [12, -26], handF: [28, -30], footF: [18, -1], mouth: 'open', ears: 0.6, gust: 0.6, wind: 3 }),
      up({ rump: [1, -16.2, 20.8, 13.9], chest: [3, -31, 17, 12], head: [5, -45.5], turn: 0.65, handN: [2, -27], handF: [12, -28], wind: 4 }),
    ],
  },
  // 抬高一隻腳，重重踩下去
  stomp: {
    loop: 3,
    wind: [
      up({ rump: [-3, -17.5, 20.5, 14.5], chest: [-5, -33, 17, 12.5], head: [-5, -48], tilt: -0.14, handN: [-14, -40], handF: [9, -44], footF: [14, -8], wind: 1 }),
      up({ rump: [-6, -21, 20, 15], chest: [-9, -37, 16.8, 12.8], head: [-9, -52], tilt: -0.26, handN: [-20, -48], handF: [9, -40], footN: [-9, -2], footF: [17, -17], mouth: 'open', ears: 0.5, wind: 2 }),
    ],
    hit: [
      up({ rump: [3, -12.5, 23, 11.6], chest: [6, -23.5, 19, 11], head: [11, -35], tilt: 0.26, turn: 0.7, handN: [-10, -26], handF: [26, -24], footN: [-10, 0], footF: [21, 0], mouth: 'bite', ears: 1, wind: 4, gust: 0.4, fx: 'quake' }),
      up({ rump: [3, -13, 22.6, 12], chest: [6, -24.5, 18.6, 11.2], head: [10, -36.5], tilt: 0.2, turn: 0.7, handN: [-9, -25], handF: [25, -23], footN: [-10, 0], footF: [21, 0], mouth: 'bite', ears: 0.8, wind: 5, gust: 0.3, fx: 'quake2' }),
    ],
    rec: [
      up({ rump: [2, -14, 22, 12.6], chest: [4, -26.5, 18, 11.5], head: [7, -39], tilt: 0.14, turn: 0.6, handN: [0, -21], handF: [16, -21], footF: [17, 0], eye: 'shut', ears: 0.4, wind: 6 }),
      stand,
    ],
  },
  // 張開雙手，命令瓜子山倒下來
  avalanche: {
    loop: 6,
    wind: [up({ rump: [-1, -14.5, 21.8, 13], chest: [-1, -27.5, 18, 11.6], head: [0, -41], tilt: 0.12, handN: [2, -22], handF: [11, -23], eye: 'shut', ears: 0.6 })],
    hit: [
      up({ cheer: true, rump: [-0.5, -17.2, 20, 14.4], chest: [0, -34, 16.8, 12.4], head: [1, -49], tilt: -0.2, turn: 0.35, handN: [-27, -52], handF: [23, -55], mouth: 'bite', ears: 0.4, wind: 1, gust: 0.7 }),
      up({ cheer: true, rump: [-0.5, -17.8, 19.8, 14.6], chest: [0, -35, 16.6, 12.6], head: [1, -50.5], tilt: -0.26, turn: 0.35, handN: [-26, -57], handF: [22, -60], footN: [-8, -1], footF: [12, -2], mouth: 'bite', ears: 0.4, wind: 3, gust: 0.9 }),
    ],
    rec: [stand],
  },
}
