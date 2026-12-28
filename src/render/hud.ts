import { CHARS } from '../fighters'
import { INTRO_FRAMES, MAX_METER, ROUND_END_FRAMES, WINS_NEEDED, type MatchState } from '../sim/state'
import { TONES } from './energy'
import { seedIcon } from './props'
import { box, INK, oval, rect, text, type Ctx } from './px'
import { VIEW_H } from './stage'

export class Hud {
  private trail = [1, 1]
  private combo = [{ n: 0, t: 0 }, { n: 0, t: 0 }]

  update(s: MatchState) {
    s.fighters.forEach((f, i) => {
      const r = f.hp / f.maxHp
      if (r > this.trail[i]) this.trail[i] = r
      else if (f.combo === 0 || f.hp <= 0) this.trail[i] += (r - this.trail[i]) * 0.08
      // 連段數顯示在攻擊方那一側
      const c = this.combo[1 - i]
      if (f.combo >= 2 && f.combo !== c.n) { c.n = f.combo; c.t = 70 }
      else if (c.t > 0) { if (--c.t === 0) c.n = 0 }
      if (f.combo === 1) { c.n = 0; c.t = 0 }
    })
  }

  /** 座標都是低解析像素 */
  draw(c: Ctx, s: MatchState, W: number, insetL: number, insetR: number, t: number, youSide: number | null, touch = false) {
    const mid = Math.floor(W / 2), barW = Math.floor(mid - 27 - Math.max(insetL, insetR, 11))
    s.fighters.forEach((f, i) => {
      const dir = i ? 1 : -1, ch = CHARS[f.char], x0 = mid + dir * 23, edge = x0 + dir * barW
      /** 從中間往外算的一段 */
      const seg = (from: number, to: number, y: number, h: number, col: string) => rect(c, dir > 0 ? x0 + from : x0 - to, y, to - from, h, col)
      seg(-1, barW + 2, 11, 15, INK); seg(0, barW + 1, 10, 17, INK)
      seg(1, barW, 12, 13, '#4a1f1a'); seg(1, barW, 12, 2, '#33130f')
      const r = f.hp / f.maxHp, len = (k: number) => Math.max(k > 0 ? 2 : 0, Math.round((barW - 1) * k))
      if (this.trail[i] > r) seg(1, 1 + len(this.trail[i]), 12, 13, '#fff0c4')
      if (r > 0) {
        const [hi, md, lo] = r < 0.25 ? (t % 24 < 12 ? ['#ff9a7a', '#f0452c', '#a82318'] : ['#f0705a', '#c42e1e', '#7d1812']) : ['#fff2a0', '#ffc52e', '#dd8a1c']
        seg(1, 1 + len(r), 12, 13, md); seg(1, 1 + len(r), 13, 2, hi); seg(1, 1 + len(r), 22, 3, lo)
      }
      for (let k = 1; k < 10; k++) seg(Math.round(barW * k / 10), Math.round(barW * k / 10) + 1, 22, 3, 'rgba(43,23,16,.35)')

      const align = i ? 'right' as const : 'left' as const
      text(c, ch.name + (youSide === null ? '' : i === youSide ? '（你）' : '（電腦）'), edge, 37, 16, { align })
      for (let k = 0; k < WINS_NEEDED; k++) {
        const x = x0 + dir * (10 + k * 17), on = s.wins[i] > k
        oval(c, x, 36, 7, 7, INK); oval(c, x, 36, 6, 6, on ? '#ffc52e' : '#6b4a3a')
        if (on) seedIcon(c, x + 0.5, 36.5); else oval(c, x, 36, 4, 4, '#523427')
      }

      // 氣條：十格，滿了會閃
      const mw = Math.min(104, Math.floor(barW * 0.62)), my = touch ? 49 : VIEW_H - 14, full = f.meter >= MAX_METER
      const mx = i ? Math.floor(W - Math.max(insetR, 11) - mw) : Math.ceil(Math.max(insetL, 11))
      box(c, mx, my, mw, 8, '#3a1d15')
      const fw = Math.floor((mw - 2) * (f.meter / MAX_METER)), fx = i ? mx + mw - 1 - fw : mx + 1
      if (fw > 0) { const [a, b] = full ? (t % 16 < 8 ? ['#ffb08a', '#ff6a3c'] : ['#fff0a8', '#ffb03a']) : ['#a8ecd4', '#4fb795']; rect(c, fx, my + 1, fw, 6, b); rect(c, fx, my + 2, fw, 1, a) }
      for (let k = 1; k < 5; k++) rect(c, mx + Math.round(mw * k / 5), my + 1, 1, 6, 'rgba(43,23,16,.5)')
      if (full && !touch) text(c, '必殺技！', i ? mx + mw : mx, my - 10, 16, { fill: '#ffc52e', bright: '#fff2a0', align })

      const cb = this.combo[i]
      if (cb.n >= 2 && cb.t > 0) text(c, `${cb.n} 連擊`, edge, 72 - Math.max(0, cb.t - 65), 20, { fill: '#ff7a2a', bright: '#ffc06a', align })
    })

    const sec = Math.ceil(s.clock / 60)
    box(c, mid - 20, 5, 40, 30, '#fff3d9'); rect(c, mid - 18, 6, 36, 1, '#ffffff'); rect(c, mid - 19, 31, 38, 3, '#dcc096')
    text(c, String(sec), mid, 19, 24, { fill: sec <= 10 ? '#d93520' : INK, edge: null, align: 'center' })
    this.banner(c, s, mid)
    this.shout(c, s, W)
  }

  /** 必殺技集氣時，招式名稱從出招的那一側橫切進來，放出去之前再衝出畫面 */
  private shout(c: Ctx, s: MatchState, W: number) {
    if (s.freeze <= 0) return
    const k = 48 - s.freeze, casters = s.fighters.filter(f => f.state === 'attack' && f.move === 'super' && f.frame === 0)
    casters.forEach((f, n) => {
      const dir = f === s.fighters[0] ? 1 : -1, tone = TONES[f.char], mid = W / 2, y = 98 + n * 52
      const enter = Math.min(1, k / 7), leave = Math.max(0, (k - 42) / 6), reach = W * enter, gone = W * leave
      // 斜斜的一條色帶，裡面有往前衝的速度線
      for (let i = gone; i < reach; i += 2) {
        const x = dir > 0 ? i : W - i - 2, top = y - 21 - (x - mid) * 0.05 * dir
        rect(c, x, top - 3, 2, 48, tone.deep); rect(c, x, top - 1, 2, 2, tone.mid); rect(c, x, top + 41, 2, 2, tone.mid)
        for (const [dy, speed, gap] of [[5, 9, 90], [14, 13, 130], [27, 11, 110], [35, 15, 150]]) if ((i - k * speed + 9000) % gap < 34) rect(c, x, top + dy, 2, 1, tone.lo)
      }
      const drift = (1 - enter) * -W * 0.6 + (k - 7) * 0.4 + leave * W * 0.8
      text(c, `${CHARS[f.char].moves.super.name}！`, mid + dir * drift, y, 38, { fill: tone.mid, bright: tone.hi, edge: '#1a0a12', align: 'center', zoom: k >= 7 && k < 10 ? 1.5 : 1 })
    })
  }

  private banner(c: Ctx, s: MatchState, mid: number) {
    let word = '', k = 0, fill = '#ffb01e', bright = '#fff2a0'
    const hot = () => { fill = '#e8452c'; bright = '#ff9a6a' }
    if (s.phase === 'intro') { k = INTRO_FRAMES - s.phaseT; word = k < 74 ? `第 ${s.round} 回合` : '準備…'; if (k >= 74) k -= 74 }
    else if (s.phase === 'fight' && s.clock > 60 * 60 - 40) { k = 60 * 60 - s.clock; word = '開打！'; hot() }
    else if (s.phase === 'roundEnd') {
      k = ROUND_END_FRAMES - s.phaseT
      if (k < 90) { word = s.clock === 0 ? '時間到！' : s.roundWinner === -1 ? '雙 K.O.！' : 'K.O.！'; hot() }
      else { k -= 90; word = s.roundWinner === null || s.roundWinner < 0 ? '平手' : `${CHARS[s.fighters[s.roundWinner].char].name} 獲勝` }
    }
    // 出現的前幾格先放大一倍，再縮回來，像蓋章
    if (word) text(c, word, mid, 104, 42, { fill, bright, align: 'center', zoom: k < 4 ? 2 : 1 })
  }
}
