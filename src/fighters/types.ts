export type CharId = 'mochi' | 'flash' | 'daifuku' | 'pepper' | 'sesame'
export type ProjId = 'seed' | 'superSeed' | 'peanut' | 'trap' | 'nut' | 'spray' | 'drop'
/** mid：站蹲都能防；low：要蹲防；high：要站防 */
export type Level = 'mid' | 'low' | 'high'

/** 相對於腳底中心。x 朝角色面向為正，y 向上為正；(x, y) 是左下角。 */
export interface Box { x: number; y: number; w: number; h: number }

export interface HitProps {
  dmg: number
  stun: number
  blockstun: number
  kb: number
  /** 打中時的推力；沒寫就和被防時一樣用 kb */
  hitKb?: number
  /** 有值時把對手打飛，數值是向上初速 */
  launch?: number
  level: Level
  /** 命中停頓格數 */
  stop: number
}

export interface HitWindow extends HitProps { from: number; to: number; box: Box }

export interface Motion { from: number; to: number; vx?: number; vy?: number; homing?: boolean }
export interface Spawn {
  at: number; proj: ProjId; x: number; y: number; vx: number; vy: number
  /** 按住前進時增加的水平速度 */
  fwd?: number
  /** 連段中（對手正在受擊）改用的速度，讓近距離也接得上 */
  chain?: { vx: number; vy: number }
  /** 從對手頭上落下，數值是左右隨機散布範圍 */
  overOpponent?: number
}

export type MoveKind = 'light' | 'heavy' | 'throw' | 'special' | 'super'
export type PoseId =
  | 'punch' | 'kick' | 'lowpunch' | 'sweep' | 'airpunch' | 'airkick' | 'throw'
  | 'cast' | 'uppercut' | 'lunge' | 'spin' | 'roll' | 'grab' | 'lob' | 'place'
  | 'barrage' | 'flurry' | 'giant' | 'rain'
  | 'scatter' | 'stomp' | 'avalanche'

export interface Move {
  name: string
  kind: MoveKind
  pose: PoseId
  total: number
  /** 打中時提早到第幾格收招；揮空或被防仍然是 total */
  hitTotal?: number
  hits: HitWindow[]
  motion?: Motion[]
  spawn?: Spawn[]
  grab?: { at: number; range: number; dmg: number }
  invuln?: [number, number]
  projInvuln?: [number, number]
  /** 有值時落地才結束，數值是落地硬直 */
  landRec?: number
  /** 打中後停止位移 */
  stopOnHit?: boolean
  /** 受擊框變矮 */
  low?: boolean
  /** 第幾格踩到地面，畫面會震一下 */
  quake?: number
  airOk?: boolean
}

export type MoveId =
  | 'stL' | 'stH' | 'crL' | 'crH' | 'airL' | 'airH' | 'throw' | 'spA' | 'spB' | 'super'

export interface Character {
  id: CharId
  name: string
  type: string
  blurb: string
  hp: number
  size: number
  walkF: number
  walkB: number
  dash: number
  jumpV: number
  airV: number
  /** 電腦操作時偏好的距離 */
  range: number
  moves: Record<MoveId, Move>
  moveInfo: { spA: string; spB: string; super: string }
}

export interface ProjDef extends HitProps {
  w: number; h: number
  g: number
  life: number
  arm: number
  limit: number
  /** 落地後留在原地 */
  stays?: boolean
  isSuper?: boolean
}
