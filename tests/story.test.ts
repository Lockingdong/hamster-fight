import { describe, expect, it } from 'vitest'
import { CHAR_IDS } from '../src/fighters'
import { beat, begin, ease, EMPTY, next, parse, roster, unlocked, type Hero, type Save } from '../src/story/progress'
import { BOSS_HP, HOME, ROUTES, SKILL, STAGES_PER_ROUTE } from '../src/story/script'

const heroes = Object.keys(ROUTES) as Hero[]
const through = (s: Save, n: number) => { for (let i = 0; i < n; i++) s = next(beat(s)); return s }

describe('劇本', () => {
  it('每條路線都打完另外三隻，最後是芝麻，四關場景都不同', () => {
    expect(heroes.sort()).toEqual([...CHAR_IDS].sort())
    for (const h of heroes) {
      const foes = ROUTES[h].chapters.map(c => c.foe)
      expect(foes).toHaveLength(STAGES_PER_ROUTE)
      expect(foes.at(-1)).toBe('sesame')
      expect([...foes, h].sort()).toEqual([...CHAR_IDS, 'sesame'].sort())
      expect(new Set(foes.map(f => HOME[f])).size).toBe(STAGES_PER_ROUTE)
    }
  })
  it('台詞沒有空白或過長，也只有在場的倉鼠會說話', () => {
    for (const h of heroes) {
      const r = ROUTES[h]
      const check = (lines: readonly (readonly unknown[])[], here: string[]) => {
        expect(lines.length).toBeGreaterThan(0)
        for (const [who, text] of lines) {
          expect((text as string).trim().length).toBeGreaterThan(0)
          expect((text as string).length).toBeLessThanOrEqual(30)
          if (who) expect(here).toContain(who)
        }
      }
      check(r.opening, [h]); check(r.ending, [h, 'sesame'])
      for (const c of r.chapters) { check(c.before, [h, c.foe]); check(c.after, [h, c.foe]) }
    }
  })
  it('一關比一關強，難度之間也不會倒過來', () => {
    for (const l of Object.values(SKILL)) for (let i = 1; i < l.length; i++) expect(l[i]).toBeGreaterThan(l[i - 1])
    for (let i = 0; i < STAGES_PER_ROUTE; i++) { expect(SKILL.normal[i]).toBeGreaterThan(SKILL.easy[i]); expect(SKILL.hard[i]).toBeGreaterThan(SKILL.normal[i]) }
    expect(BOSS_HP.easy).toBeLessThan(BOSS_HP.hard)
  })
})

describe('闖關進度', () => {
  it('過關後前進，看完對話前重新整理也接得回來', () => {
    let s = begin(EMPTY, 'flash', 'normal')
    expect(s.run).toEqual({ hero: 'flash', stage: 0, level: 'normal', won: false })
    s = beat(s)
    expect(parse(JSON.stringify(s)).run).toEqual({ hero: 'flash', stage: 0, level: 'normal', won: true })
    s = next(s)
    expect(s.run).toEqual({ hero: 'flash', stage: 1, level: 'normal', won: false })
    // 沒打贏就不會前進
    expect(next(s)).toEqual(s)
  })
  it('降低難度會留在同一關，簡單不能再降', () => {
    const s = through(begin(EMPTY, 'mochi', 'normal'), 2)
    expect(ease(s).run).toMatchObject({ stage: 2, level: 'easy' })
    expect(ease(ease(s)).run).toMatchObject({ level: 'easy' })
  })
  it('破關才拿得到芝麻，重新整理後還在', () => {
    let s = through(begin(EMPTY, 'pepper', 'easy'), 3)
    expect(unlocked(s)).toBe(false)
    expect(roster(s)).not.toContain('sesame')
    s = beat(s)
    expect(roster(s)).toContain('sesame')
    s = parse(JSON.stringify(next(s)))
    expect(s).toEqual({ cleared: ['pepper'], run: null })
    // 同一隻再破一次不會重複，換新的一輪也不會失去
    s = through(begin(s, 'pepper', 'hard'), 4)
    expect(s.cleared).toEqual(['pepper'])
    expect(unlocked(begin(s, 'mochi', 'easy'))).toBe(true)
  })
  it('壞掉的存檔當作沒有', () => {
    for (const t of [null, '', '{', 'null', '3', '[]', '{"cleared":5,"run":7}', '{"run":{"hero":"sesame","stage":0,"level":"easy"}}', '{"run":{"hero":"mochi","stage":9,"level":"easy"}}', '{"run":{"hero":"mochi","stage":1,"level":"超難"}}'])
      expect(parse(t)).toEqual(EMPTY)
    expect(parse('{"cleared":["mochi","mochi","貓"],"run":null}').cleared).toEqual(['mochi'])
  })
})
