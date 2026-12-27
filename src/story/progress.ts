import type { Difficulty } from '../ai/cpu'
import { CHAR_IDS } from '../fighters'
import type { CharId } from '../fighters/types'
import { ROUTES, STAGES_PER_ROUTE } from './script'

export type Hero = keyof typeof ROUTES
/** won 表示這一關打贏了，但打贏後的對話還沒看完 */
export interface Run { hero: Hero; stage: number; level: Difficulty; won: boolean }
export interface Save { cleared: Hero[]; run: Run | null }

const KEY = 'hf-story', LEVELS: Difficulty[] = ['easy', 'normal', 'hard']
export const EMPTY: Save = { cleared: [], run: null }

const isHero = (v: unknown): v is Hero => typeof v === 'string' && v in ROUTES
export const unlocked = (s: Save) => s.cleared.length > 0
/** 自由對戰能選的倉鼠 */
export const roster = (s: Save): CharId[] => (unlocked(s) ? [...CHAR_IDS, 'sesame'] : CHAR_IDS)

export const begin = (s: Save, hero: Hero, level: Difficulty): Save => ({ ...s, run: { hero, stage: 0, level, won: false } })
/** 打贏目前這一關；最後一關打贏就算破關 */
export function beat(s: Save): Save {
  if (!s.run) return s
  const last = s.run.stage === STAGES_PER_ROUTE - 1
  return { cleared: last && !s.cleared.includes(s.run.hero) ? [...s.cleared, s.run.hero] : s.cleared, run: { ...s.run, won: true } }
}
/** 看完打贏後的對話，前往下一關；沒有下一關就結束 */
export function next(s: Save): Save {
  if (!s.run?.won) return s
  const stage = s.run.stage + 1
  return { ...s, run: stage < STAGES_PER_ROUTE ? { ...s.run, stage, won: false } : null }
}
/** 降一級難度，已經是簡單就不變 */
export function ease(s: Save): Save {
  if (!s.run) return s
  return { ...s, run: { ...s.run, level: LEVELS[Math.max(0, LEVELS.indexOf(s.run.level) - 1)] } }
}

/** 存檔可能被改過或壞掉，看不懂的部分一律當作沒有 */
export function parse(text: string | null): Save {
  let v: any
  try { v = JSON.parse(text ?? '') } catch { return EMPTY }
  if (!v || typeof v !== 'object') return EMPTY
  const r = v.run
  const ok = r && isHero(r.hero) && LEVELS.includes(r.level) && Number.isInteger(r.stage) && r.stage >= 0 && r.stage < STAGES_PER_ROUTE
  return {
    cleared: Array.isArray(v.cleared) ? [...new Set<Hero>(v.cleared.filter(isHero))] : [],
    run: ok ? { hero: r.hero, stage: r.stage, level: r.level, won: r.won === true } : null,
  }
}

/** 無痕模式可能存不了，那就只記在這次開啟的期間 */
export function load(): Save { try { return parse(localStorage.getItem(KEY)) } catch { return EMPTY } }
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* 同上 */ } }
