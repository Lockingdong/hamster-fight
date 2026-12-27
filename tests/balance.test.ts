import { expect, it } from 'vitest'
import { CHAR_IDS } from '../src/fighters'
import type { CharId } from '../src/fighters'
import { BOSS_HP, ROUTES, SKILL } from '../src/story/script'
import { playMatch } from './helpers'

// 平常只跑少量當作防呆；npm run balance 會多跑並印出勝率表。
const N = process.env.BALANCE ? 60 : 2

it('電腦互打一定會分出結果，不會卡死', () => {
  const win: Record<string, number> = {}, games: Record<string, number> = {}
  const rows: string[] = []
  let frames = 0, total = 0, timeouts = 0
  for (const a of CHAR_IDS) for (const b of CHAR_IDS) {
    if (a === b) continue
    let w = 0
    for (let k = 0; k < N; k++) {
      const r = playMatch(a, b, k * 101 + 17)
      expect(r.s.phase).toBe('matchEnd')
      frames += r.frames; total++
      if (r.s.clock === 0) timeouts++
      games[a] = (games[a] ?? 0) + 1; games[b] = (games[b] ?? 0) + 1
      if (r.s.matchWinner === 0) { w++; win[a] = (win[a] ?? 0) + 1 }
      if (r.s.matchWinner === 1) win[b] = (win[b] ?? 0) + 1
    }
    rows.push(`${a} vs ${b}: ${Math.round((w / N) * 100)}%`)
  }
  if (process.env.BALANCE) {
    console.log(rows.join('\n'))
    for (const c of CHAR_IDS) console.log(c, `${Math.round(((win[c] ?? 0) / games[c]) * 100)}%`)
    console.log('平均每場秒數', Math.round(frames / total / 60), '末回合時間到', timeouts, '/', total)
  }
}, 120000)

it('難度越高越強', () => {
  let w = 0
  const n = process.env.BALANCE ? 60 : 12
  for (let k = 0; k < n; k++) if (playMatch('mochi', 'mochi', k + 1, 'hard', 'easy').s.matchWinner === 0) w++
  if (process.env.BALANCE) console.log('困難 vs 簡單', w, '/', n)
  expect(w / n).toBeGreaterThan(0.7)
}, 60000)

/** 後面那一隻的勝率，平手算一半 */
const rate = (a: CharId, b: CharId, la: number | 'normal' | 'hard', lb: number | 'normal' | 'hard', n: number, hp?: number) => {
  let w = 0
  for (let k = 0; k < n; k++) {
    const r = playMatch(a, b, k * 101 + 17, la, lb, hp)
    expect(r.s.phase).toBe('matchEnd')
    w += r.s.matchWinner === 1 ? 1 : r.s.matchWinner === -1 ? 0.5 : 0
  }
  return w / n
}
const pc = (v: number) => `${Math.round(v * 100)}%`

it('芝麻和其他四隻實力相當，魔王版比較強', () => {
  let free = 0, boss = 0
  for (const a of CHAR_IDS) {
    const f = (rate(a, 'sesame', 'normal', 'normal', N) + rate(a, 'sesame', 'hard', 'hard', N)) / 2, b = rate(a, 'sesame', 'normal', 'normal', N, BOSS_HP.normal)
    if (process.env.BALANCE) console.log(`芝麻 對 ${a}`, pc(f), '魔王版', pc(b))
    free += f / 4; boss += b / 4
  }
  if (process.env.BALANCE) { console.log('芝麻平均', pc(free), '魔王版', pc(boss)); expect(free).toBeGreaterThan(0.42); expect(free).toBeLessThan(0.58); expect(boss).toBeGreaterThan(free) }
}, 120000)

it('闖關一關比一關難', () => {
  // 對手的勝率：四條路線平均，玩家用普通強度的電腦代替
  for (const lv of ['easy', 'normal', 'hard'] as const) {
    const r = SKILL[lv].map((sk, i) => Object.entries(ROUTES).reduce((sum, [h, x]) => sum + rate(h as CharId, x.chapters[i].foe, 'normal', sk, N, i === 3 ? BOSS_HP[lv] : undefined), 0) / 4)
    if (process.env.BALANCE) { console.log(lv, '各關對手勝率', r.map(pc).join(' → ')); for (let i = 1; i < 4; i++) expect(r[i]).toBeGreaterThanOrEqual(r[i - 1] - 0.03) }
  }
}, 120000)
