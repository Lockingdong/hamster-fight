import { afterEach, describe, expect, it, vi } from 'vitest'
import { tense } from '../src/audio/music'
import { climb } from '../src/audio/sfx'
import { createMatch } from '../src/sim/state'

describe('連段音高', () => {
  it('從第二下開始逐下升高，第六下封頂', () => {
    expect(climb(0)).toBe(1)
    expect(climb(1)).toBe(1)
    for (let n = 2; n <= 6; n++) expect(climb(n)).toBeGreaterThan(climb(n - 1))
    expect(climb(20)).toBe(climb(6))
  })
})

describe('音樂', () => {
  it('任一方血量低於三成才進入緊張段落', () => {
    const s = createMatch('mochi', 'flash', 1), [a, b] = s.fighters
    expect(tense(s)).toBe(false)
    a.hp = a.maxHp * 0.3; expect(tense(s)).toBe(false)
    a.hp = a.maxHp * 0.29; expect(tense(s)).toBe(true)
    a.hp = a.maxHp; b.hp = 1; expect(tense(s)).toBe(true)
  })
})

describe('音樂與音效的開關', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })
  /** 用指定的存檔重新載入，像重新整理頁面 */
  const reload = async (saved: Map<string, string>) => {
    vi.resetModules()
    vi.stubGlobal('localStorage', { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => saved.set(k, v) })
    return { ...await import('../src/audio/sfx'), ...await import('../src/audio/music') }
  }
  it('新玩家兩個都開；以前關掉音效的人，音樂也先關著', async () => {
    const fresh = await reload(new Map())
    expect([fresh.isMuted(), fresh.isMusicOn()]).toEqual([false, true])
    const old = await reload(new Map([['hf-muted', '1']]))
    expect([old.isMuted(), old.isMusicOn()]).toEqual([true, false])
  })
  it('各自記住，互不影響', async () => {
    const saved = new Map<string, string>()
    ;(await reload(saved)).setMuted(true)
    const a = await reload(saved)
    expect([a.isMuted(), a.isMusicOn()]).toEqual([true, true])
    a.setMuted(false); a.setMusic(false)
    const b = await reload(saved)
    expect([b.isMuted(), b.isMusicOn()]).toEqual([false, false])
  })
})
