import { CHARS } from '../fighters'
import type { CharId, MoveId, ProjId } from '../fighters/types'

export const STAGE_W = 1500
export const WALL = 45
export const MAX_GAP = 850
export const GRAVITY = 0.8
export const MAX_METER = 1000
export const ROUND_FRAMES = 60 * 60
export const WINS_NEEDED = 2
export const MAX_ROUNDS = 5
export const INTRO_FRAMES = 110
export const ROUND_END_FRAMES = 200

export type FState =
  | 'idle' | 'walkF' | 'walkB' | 'crouch' | 'dash' | 'backdash' | 'prejump' | 'air' | 'land'
  | 'attack' | 'hitstun' | 'blockstun' | 'launched' | 'thrown' | 'knockdown' | 'getup'
  | 'win' | 'lose' | 'ko'

export type Cmd = 'light' | 'heavy' | 'spA' | 'spB' | 'super'

export interface Fighter {
  char: CharId
  x: number; y: number; vx: number; vy: number
  facing: 1 | -1
  hp: number
  /** 滿血時的數值；魔王會比角色本來的多 */
  maxHp: number
  meter: number
  state: FState
  frame: number
  move: MoveId | null
  /** 0 未接觸、1 命中、2 被防 */
  moveHit: 0 | 1 | 2
  hitMask: number
  stun: number
  crouching: boolean
  combo: number
  juggle: number
  /** 這套連段已經出了幾下輕攻擊 */
  lights: number
  invuln: number
  noThrow: number
  jumpDir: number
  thrownDmg: number
  hist: number[]
  cmd: Cmd | null
  cmdT: number
  /** 按下指令當時有沒有按著下；命中停頓中提早放開也算數 */
  cmdLow: boolean
}

export interface Projectile {
  id: number; owner: 0 | 1; kind: ProjId
  x: number; y: number; vx: number; vy: number; age: number
}

export type EventType =
  | 'hit' | 'block' | 'swing' | 'jump' | 'land' | 'dash' | 'throw' | 'tech' | 'super' | 'shoot'
  | 'poof' | 'fall' | 'ko' | 'fight' | 'timeup' | 'roundStart'
/** 被什麼打中，給音效區分用，不影響勝負 */
export type HitBy = 'body' | 'shot' | 'throw' | 'super'
export interface GameEvent { type: EventType; who: number; x: number; y: number; power: number; by?: HitBy }

export type Phase = 'intro' | 'fight' | 'roundEnd' | 'matchEnd'

export interface MatchState {
  frame: number
  rng: number
  phase: Phase
  phaseT: number
  clock: number
  round: number
  wins: [number, number]
  /** 0、1 是玩家；-1 平手；null 尚未分出 */
  roundWinner: number | null
  matchWinner: number | null
  fighters: [Fighter, Fighter]
  projectiles: Projectile[]
  nextId: number
  hitstop: number
  freeze: number
  events: GameEvent[]
}

export function newFighter(char: CharId, side: 0 | 1, meter = 0, hp = CHARS[char].hp): Fighter {
  return {
    char, x: STAGE_W / 2 + (side ? 170 : -170), y: 0, vx: 0, vy: 0, facing: side ? -1 : 1,
    hp, maxHp: hp, meter, state: 'idle', frame: 0, move: null, moveHit: 0, hitMask: 0, stun: 0,
    crouching: false, combo: 0, juggle: 0, lights: 0, invuln: 0, noThrow: 0, jumpDir: 0, thrownDmg: 0,
    hist: [], cmd: null, cmdT: 0, cmdLow: false,
  }
}

/** hp2 可以指定第二位的血量，闖關的魔王用 */
export function createMatch(p1: CharId, p2: CharId, seed: number, hp2?: number): MatchState {
  return {
    frame: 0, rng: seed | 0, phase: 'intro', phaseT: INTRO_FRAMES, clock: ROUND_FRAMES, round: 1,
    wins: [0, 0], roundWinner: null, matchWinner: null,
    fighters: [newFighter(p1, 0), newFighter(p2, 1, 0, hp2)],
    projectiles: [], nextId: 1, hitstop: 0, freeze: 0, events: [],
  }
}

/** 狀態是純資料，複製後可獨立續跑；日後線上對戰的回溯同步會用到。 */
export const cloneState = (s: MatchState): MatchState => structuredClone(s)
