import type { CharId, Move, PoseId } from '../fighters/types'
import { moveOf } from '../sim/collision'
import type { Fighter } from '../sim/state'
import { CLIPS, LOOPS, type Loop } from './clips'
import { COATS } from './coats'
import { drawHamster, type PixelPose } from './hamster'
import type { View } from './raster'

const cycle = (l: Loop, t: number, rev = false): PixelPose => {
  const n = l.frames.length, i = Math.floor(t / l.t) % n
  return l.frames[rev ? n - 1 - i : i]
}
const once = (l: Loop, t: number) => l.frames[Math.min(l.frames.length - 1, Math.floor(t / l.t))]
/** 第 t 格落在長度 len 的時段裡，平均分給各個姿勢 */
const share = (f: PixelPose[], t: number, len: number) => f[Math.max(0, Math.min(f.length - 1, Math.floor(t / Math.max(1, len) * f.length)))]

/** 招式從第幾格到第幾格有作用 */
export function activeSpan(m: Move): [number, number] {
  const at = m.hits[0]?.from ?? m.spawn?.[0].at ?? m.grab?.at ?? 6
  return [at, m.hits.at(-1)?.to ?? (m.spawn && m.spawn.length > 1 ? m.spawn.at(-1)!.at + 3 : at + (m.grab ? 24 : 5))]
}

/** 依狀態挑出這一格的姿勢。只讀取狀態；t 是畫面自己的計時 */
export function poseOf(f: Fighter, t: number): PixelPose {
  switch (f.state) {
    case 'idle': return cycle(LOOPS.idle, t)
    case 'walkF': return cycle(LOOPS.walk, t)
    case 'walkB': return cycle(LOOPS.walk, t, true)
    case 'crouch': return cycle(LOOPS.crouch, t)
    case 'dash': return cycle(LOOPS.dash, f.frame)
    case 'backdash': return once(LOOPS.backdash, f.frame)
    case 'prejump': case 'land': return LOOPS.squash.frames[0]
    case 'air': return (f.vy > 5 ? LOOPS.rise : f.vy > -5 ? LOOPS.float : LOOPS.fall).frames[0]
    case 'hitstun': return once(f.crouching ? LOOPS.hurtLow : LOOPS.hurt, f.frame)
    case 'blockstun': return (f.crouching ? LOOPS.guardLow : LOOPS.guard).frames[0]
    case 'thrown': return once(LOOPS.thrown, f.frame)
    case 'launched': return (f.vy > 1 ? LOOPS.flyUp : LOOPS.flyDown).frames[0]
    case 'knockdown': case 'ko': return once(LOOPS.lying, f.frame)
    case 'getup': return once(LOOPS.getup, f.frame)
    case 'win': return cycle(LOOPS.win, t)
    case 'lose': return cycle(LOOPS.lose, t)
    case 'attack': return attackPose(moveOf(f)!, f.frame, f.moveHit > 0)
  }
}

function attackPose(m: Move, fr: number, touched: boolean): PixelPose {
  const c = CLIPS[m.pose], [from, to] = activeSpan(m), end = m.pose === 'giant' ? to : Math.min(m.total, to + 34)
  // 前一格就先換成出招姿勢，判定出現時畫面已經到位
  if (fr < from - 1) return share(c.wind, fr, from - 1)
  // 沒抓到人時停在撲空的姿勢，抓到才做甩出去的動作
  if (m.grab && !touched) return fr <= from + 12 ? c.hit[0] : c.rec[0]
  if (m.stopOnHit && touched && !c.wind[0].fx) return share(c.rec, fr - from, 24)
  if (fr <= to) return c.loop ? c.hit[Math.floor((fr - from + 1) / c.loop) % c.hit.length] : share(c.hit, fr - from, to - from + 1)
  return share(c.rec, fr - to - 1, end - to - 1)
}

// ---- 烘成圖 ----

export interface Baked { img: HTMLCanvasElement; v: View }
const cache = new Map<CharId, Map<PixelPose, Baked>>()

/** 每種姿勢只畫一次，之後直接貼圖 */
export function bake(id: CharId, p: PixelPose): Baked {
  let m = cache.get(id)
  if (!m) cache.set(id, m = new Map())
  let b = m.get(p)
  if (!b) {
    const s = drawHamster(p, COATS[id]), img = document.createElement('canvas')
    img.width = s.v.w; img.height = s.v.h
    img.getContext('2d')!.putImageData(new ImageData(s.px, s.v.w, s.v.h), 0, 0)
    m.set(p, b = { img, v: s.v })
  }
  return b
}

const COMMON: PoseId[] = ['punch', 'kick', 'lowpunch', 'sweep', 'airpunch', 'airkick', 'throw']
const posesOf = (extra: PoseId[]) => [
  ...Object.values(LOOPS).flatMap((l: Loop) => l.frames),
  ...[...COMMON, ...extra].flatMap(k => [...CLIPS[k].wind, ...CLIPS[k].hit, ...CLIPS[k].rec]),
]
/** 趁空檔把一隻倉鼠的全部姿勢先畫好，對戰中就不會頓 */
export function warmUp(id: CharId, moves: Record<string, Move>) {
  const todo = [...new Set(posesOf([moves.spA.pose, moves.spB.pose, moves.super.pose]))]
  const run = () => {
    const end = performance.now() + 5
    while (todo.length && performance.now() < end) bake(id, todo.pop()!)
    if (todo.length) setTimeout(run, 8)
  }
  run()
}
