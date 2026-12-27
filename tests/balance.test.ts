import { expect, it } from 'vitest'
import { CHAR_IDS } from '../src/fighters'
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
